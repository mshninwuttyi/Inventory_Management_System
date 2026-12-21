using IMS.Database.AppDbContextModels;
using IMS.Domain.Features.Suppliers.Models;
using IMS.Shared;
using Microsoft.EntityFrameworkCore;

namespace IMS.Domain.Features.Suppliers;

public class SuppliersServices
{
    private readonly AppDbContext _db;

    public SuppliersServices(AppDbContext db)
    {
        _db = db;
    }

    public async Task<Result<List<SupplierResponseModel>>> GetListAsync(string? search)
    {
        var query = _db.Suppliers.AsNoTracking().Where(x => !x.IsDeleted);

        if (!string.IsNullOrWhiteSpace(search))
        {
            search = search.Trim();
            query = query.Where(x =>
                x.SupplierCode.Contains(search) ||
                x.SupplierName.Contains(search) ||
                (x.ContactPerson != null && x.ContactPerson.Contains(search)));
        }

        var list = await query
            .OrderBy(x => x.SupplierName)
            .Select(x => ToResponse(x))
            .ToListAsync();

        return Result<List<SupplierResponseModel>>.Success(list);
    }

    public async Task<Result<SupplierResponseModel>> GetByIdAsync(int id)
    {
        var item = await _db.Suppliers.AsNoTracking()
            .FirstOrDefaultAsync(x => x.SupplierId == id && !x.IsDeleted);

        return item is null
            ? Result<SupplierResponseModel>.NotFound("Supplier not found.")
            : Result<SupplierResponseModel>.Success(ToResponse(item));
    }

    public async Task<Result<SupplierResponseModel>> CreateAsync(SupplierCreateRequestModel request)
    {
        var code = request.SupplierCode.Trim();
        if (await CodeExistsAsync(code))
            return Result<SupplierResponseModel>.ValidationError($"Supplier code '{code}' already exists.");

        // Set IsActive explicitly: EF skips 'false' (the bool default) on insert when the
        // column has a DB default, so relying on the default is error-prone.
        // CreatedAt comes from the DB default (SYSUTCDATETIME()).
        var item = new Supplier
        {
            IsActive = true,
            SupplierCode = code,
            SupplierName = request.SupplierName.Trim(),
            ContactPerson = request.ContactPerson?.Trim(),
            Phone = request.Phone?.Trim(),
            Email = request.Email?.Trim(),
            Address = request.Address?.Trim(),
        };

        _db.Suppliers.Add(item);
        await _db.SaveChangesAsync();

        return Result<SupplierResponseModel>.Success(ToResponse(item), "Supplier created.");
    }

    public async Task<Result<SupplierResponseModel>> UpdateAsync(int id, SupplierUpdateRequestModel request)
    {
        var item = await _db.Suppliers.FirstOrDefaultAsync(x => x.SupplierId == id && !x.IsDeleted);
        if (item is null)
            return Result<SupplierResponseModel>.NotFound("Supplier not found.");

        var code = request.SupplierCode.Trim();
        if (await CodeExistsAsync(code, excludeId: id))
            return Result<SupplierResponseModel>.ValidationError($"Supplier code '{code}' already exists.");

        item.SupplierCode = code;
        item.SupplierName = request.SupplierName.Trim();
        item.ContactPerson = request.ContactPerson?.Trim();
        item.Phone = request.Phone?.Trim();
        item.Email = request.Email?.Trim();
        item.Address = request.Address?.Trim();
        item.IsActive = request.IsActive;
        item.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        return Result<SupplierResponseModel>.Success(ToResponse(item), "Supplier updated.");
    }

    /// <summary>Soft delete: the row stays in the table with IsDeleted = 1.</summary>
    public async Task<Result<bool>> DeleteAsync(int id)
    {
        var item = await _db.Suppliers.FirstOrDefaultAsync(x => x.SupplierId == id && !x.IsDeleted);
        if (item is null)
            return Result<bool>.NotFound("Supplier not found.");

        item.IsDeleted = true;
        item.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        return Result<bool>.Success(true, "Supplier deleted.");
    }

    // The unique index covers deleted rows too, so check against all rows.
    private Task<bool> CodeExistsAsync(string code, int? excludeId = null) =>
        _db.Suppliers.AnyAsync(x => x.SupplierCode == code && x.SupplierId != excludeId);

    private static SupplierResponseModel ToResponse(Supplier x) => new()
    {
        SupplierId = x.SupplierId,
        SupplierCode = x.SupplierCode,
        SupplierName = x.SupplierName,
        ContactPerson = x.ContactPerson,
        Phone = x.Phone,
        Email = x.Email,
        Address = x.Address,
        IsActive = x.IsActive,
        CreatedAt = x.CreatedAt,
        UpdatedAt = x.UpdatedAt,
    };
}
