using IMS.Database.AppDbContextModels;
using IMS.Domain.Features.PurchaseOrders.Models;
using IMS.Shared;
using Microsoft.EntityFrameworkCore;

namespace IMS.Domain.Features.PurchaseOrders;

public class PurchaseOrdersServices
{
    private readonly AppDbContext _db;

    public PurchaseOrdersServices(AppDbContext db)
    {
        _db = db;
    }

    // ---------- Queries ----------

    public async Task<Result<List<PurchaseOrderListItemModel>>> GetListAsync(string? search, string? status)
    {
        var query = _db.PurchaseOrders.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(status))
        {
            if (!PurchaseOrderStatus.All.Contains(status))
                return Result<List<PurchaseOrderListItemModel>>.ValidationError($"Unknown status '{status}'.");
            query = query.Where(x => x.Status == status);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            search = search.Trim();
            query = query.Where(x => x.PoNumber.Contains(search) || x.Supplier.SupplierName.Contains(search));
        }

        var list = await query
            .OrderByDescending(x => x.PurchaseOrderId)
            .Select(x => new PurchaseOrderListItemModel
            {
                PurchaseOrderId = x.PurchaseOrderId,
                PoNumber = x.PoNumber,
                SupplierId = x.SupplierId,
                SupplierName = x.Supplier.SupplierName,
                OrderDate = x.OrderDate,
                ExpectedDate = x.ExpectedDate,
                Status = x.Status,
                TotalAmount = x.TotalAmount,
                ItemCount = x.PurchaseOrderItems.Count,
            })
            .ToListAsync();

        return Result<List<PurchaseOrderListItemModel>>.Success(list);
    }

    public async Task<Result<PurchaseOrderDetailModel>> GetByIdAsync(int id)
    {
        var po = await LoadAsync(id, tracking: false);
        return po is null
            ? Result<PurchaseOrderDetailModel>.NotFound("Purchase order not found.")
            : Result<PurchaseOrderDetailModel>.Success(ToDetail(po));
    }

    // ---------- Create / update / delete (Draft only) ----------

    public async Task<Result<PurchaseOrderDetailModel>> CreateAsync(PurchaseOrderSaveRequestModel request)
    {
        var error = await ValidateAsync(request);
        if (error is not null)
            return Result<PurchaseOrderDetailModel>.ValidationError(error);

        var po = new PurchaseOrder
        {
            PoNumber = await NextPoNumberAsync(request.OrderDate!.Value.Year),
            Status = PurchaseOrderStatus.Draft,
        };
        ApplyHeader(po, request);
        ApplyItems(po, request.Items);

        _db.PurchaseOrders.Add(po);
        await _db.SaveChangesAsync();

        return await DetailAsync(po.PurchaseOrderId, "Purchase order created.");
    }

    public async Task<Result<PurchaseOrderDetailModel>> UpdateAsync(int id, PurchaseOrderSaveRequestModel request)
    {
        var po = await LoadAsync(id, tracking: true);
        if (po is null)
            return Result<PurchaseOrderDetailModel>.NotFound("Purchase order not found.");
        if (po.Status != PurchaseOrderStatus.Draft)
            return Result<PurchaseOrderDetailModel>.Conflict($"Only Draft orders can be edited. {po.PoNumber} is {po.Status}.");

        var error = await ValidateAsync(request);
        if (error is not null)
            return Result<PurchaseOrderDetailModel>.ValidationError(error);

        ApplyHeader(po, request);
        ApplyItems(po, request.Items);
        po.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        return await DetailAsync(po.PurchaseOrderId, "Purchase order updated.");
    }

    /// <summary>Hard delete (lines are removed by ON DELETE CASCADE). Draft only.</summary>
    public async Task<Result<bool>> DeleteAsync(int id)
    {
        var po = await _db.PurchaseOrders.FirstOrDefaultAsync(x => x.PurchaseOrderId == id);
        if (po is null)
            return Result<bool>.NotFound("Purchase order not found.");
        if (po.Status != PurchaseOrderStatus.Draft)
            return Result<bool>.Conflict($"Only Draft orders can be deleted. {po.PoNumber} is {po.Status}. Cancel it instead.");

        _db.PurchaseOrders.Remove(po);
        await _db.SaveChangesAsync();

        return Result<bool>.Success(true, "Purchase order deleted.");
    }

    // ---------- Status changes ----------

    public Task<Result<PurchaseOrderDetailModel>> SubmitAsync(int id) =>
        ChangeStatusAsync(id, PurchaseOrderStatus.Submitted, [PurchaseOrderStatus.Draft],
            po => po.SubmittedAt = DateTime.UtcNow);

    public Task<Result<PurchaseOrderDetailModel>> ReceiveAsync(int id) =>
        ChangeStatusAsync(id, PurchaseOrderStatus.Received, [PurchaseOrderStatus.Submitted],
            po => po.ReceivedAt = DateTime.UtcNow);

    public Task<Result<PurchaseOrderDetailModel>> CancelAsync(int id) =>
        ChangeStatusAsync(id, PurchaseOrderStatus.Cancelled, [PurchaseOrderStatus.Draft, PurchaseOrderStatus.Submitted],
            po => po.CancelledAt = DateTime.UtcNow);

    private async Task<Result<PurchaseOrderDetailModel>> ChangeStatusAsync(
        int id, string newStatus, string[] allowedFrom, Action<PurchaseOrder> stamp)
    {
        var po = await _db.PurchaseOrders.FirstOrDefaultAsync(x => x.PurchaseOrderId == id);
        if (po is null)
            return Result<PurchaseOrderDetailModel>.NotFound("Purchase order not found.");
        if (!allowedFrom.Contains(po.Status))
            return Result<PurchaseOrderDetailModel>.Conflict(
                $"Cannot change {po.PoNumber} from {po.Status} to {newStatus}.");

        po.Status = newStatus;
        po.UpdatedAt = DateTime.UtcNow;
        stamp(po);
        await _db.SaveChangesAsync();

        return await DetailAsync(id, $"Purchase order {newStatus.ToLowerInvariant()}.");
    }

    // ---------- Helpers ----------

    /// <summary>Business rules that DataAnnotations can't check. Returns an error message or null.</summary>
    private async Task<string?> ValidateAsync(PurchaseOrderSaveRequestModel request)
    {
        if (request.ExpectedDate is not null && request.ExpectedDate < request.OrderDate)
            return "Expected date cannot be before the order date.";

        var supplierOk = await _db.Suppliers.AnyAsync(x =>
            x.SupplierId == request.SupplierId && x.IsActive && !x.IsDeleted);
        if (!supplierOk)
            return "Supplier not found or inactive.";

        var productIds = request.Items.Select(i => i.ProductId).ToList();
        if (productIds.Count != productIds.Distinct().Count())
            return "Each product can appear only once. Combine duplicate lines into one quantity.";

        var activeCount = await _db.Products.CountAsync(x =>
            productIds.Contains(x.ProductId) && x.IsActive && !x.IsDeleted);
        if (activeCount != productIds.Count)
            return "One or more products were not found or are inactive.";

        return null;
    }

    private static void ApplyHeader(PurchaseOrder po, PurchaseOrderSaveRequestModel request)
    {
        po.SupplierId = request.SupplierId;
        po.OrderDate = request.OrderDate!.Value;
        po.ExpectedDate = request.ExpectedDate;
        po.Remark = string.IsNullOrWhiteSpace(request.Remark) ? null : request.Remark.Trim();
    }

    /// <summary>
    /// Syncs lines by product: updates matching lines, adds new ones, removes missing ones.
    /// (Updating in place avoids clashing with the unique (PurchaseOrderId, ProductId) index.)
    /// </summary>
    private static void ApplyItems(PurchaseOrder po, List<PurchaseOrderItemRequestModel> items)
    {
        var requested = items.ToDictionary(i => i.ProductId);

        foreach (var existing in po.PurchaseOrderItems.Where(x => !requested.ContainsKey(x.ProductId)).ToList())
            po.PurchaseOrderItems.Remove(existing); // required FK → EF deletes the orphan

        foreach (var item in items)
        {
            var line = po.PurchaseOrderItems.FirstOrDefault(x => x.ProductId == item.ProductId);
            if (line is null)
            {
                line = new PurchaseOrderItem { ProductId = item.ProductId };
                po.PurchaseOrderItems.Add(line);
            }

            line.Quantity = Math.Round(item.Quantity, 2);
            line.UnitPrice = Math.Round(item.UnitPrice, 2);
            line.LineTotal = Math.Round(line.Quantity * line.UnitPrice, 2);
        }

        po.TotalAmount = po.PurchaseOrderItems.Sum(x => x.LineTotal);
    }

    /// <summary>
    /// Next number for the year, e.g. PO-2026-0001. The unique index on PoNumber protects
    /// against two users creating an order at the same moment (the second save fails).
    /// </summary>
    private async Task<string> NextPoNumberAsync(int year)
    {
        var prefix = $"PO-{year}-";
        var last = await _db.PurchaseOrders
            .Where(x => x.PoNumber.StartsWith(prefix))
            .OrderByDescending(x => x.PoNumber)
            .Select(x => x.PoNumber)
            .FirstOrDefaultAsync();

        var next = last is null ? 1 : int.Parse(last[prefix.Length..]) + 1;
        return $"{prefix}{next:D4}";
    }

    private Task<PurchaseOrder?> LoadAsync(int id, bool tracking)
    {
        var query = _db.PurchaseOrders
            .Include(x => x.Supplier)
            .Include(x => x.PurchaseOrderItems).ThenInclude(i => i.Product)
            .AsQueryable();
        if (!tracking)
            query = query.AsNoTracking();
        return query.FirstOrDefaultAsync(x => x.PurchaseOrderId == id);
    }

    private async Task<Result<PurchaseOrderDetailModel>> DetailAsync(int id, string message)
    {
        var po = await LoadAsync(id, tracking: false);
        return Result<PurchaseOrderDetailModel>.Success(ToDetail(po!), message);
    }

    private static PurchaseOrderDetailModel ToDetail(PurchaseOrder x) => new()
    {
        PurchaseOrderId = x.PurchaseOrderId,
        PoNumber = x.PoNumber,
        SupplierId = x.SupplierId,
        SupplierCode = x.Supplier.SupplierCode,
        SupplierName = x.Supplier.SupplierName,
        OrderDate = x.OrderDate,
        ExpectedDate = x.ExpectedDate,
        Status = x.Status,
        Remark = x.Remark,
        TotalAmount = x.TotalAmount,
        SubmittedAt = x.SubmittedAt,
        ReceivedAt = x.ReceivedAt,
        CancelledAt = x.CancelledAt,
        CreatedAt = x.CreatedAt,
        UpdatedAt = x.UpdatedAt,
        Items = x.PurchaseOrderItems
            .OrderBy(i => i.PurchaseOrderItemId)
            .Select(i => new PurchaseOrderItemModel
            {
                PurchaseOrderItemId = i.PurchaseOrderItemId,
                ProductId = i.ProductId,
                ProductCode = i.Product.ProductCode,
                ProductName = i.Product.ProductName,
                Unit = i.Product.Unit,
                Quantity = i.Quantity,
                UnitPrice = i.UnitPrice,
                LineTotal = i.LineTotal,
            })
            .ToList(),
    };
}
