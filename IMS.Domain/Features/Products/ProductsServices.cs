using IMS.Database.AppDbContextModels;
using IMS.Domain.Features.Products.Models;
using IMS.Shared;
using Microsoft.EntityFrameworkCore;

namespace IMS.Domain.Features.Products;

public class ProductsServices
{
    private readonly AppDbContext _db;

    public ProductsServices(AppDbContext db)
    {
        _db = db;
    }

    public async Task<Result<List<ProductResponseModel>>> GetListAsync(string? search)
    {
        var query = _db.Products.AsNoTracking().Where(x => !x.IsDeleted);

        if (!string.IsNullOrWhiteSpace(search))
        {
            search = search.Trim();
            query = query.Where(x => x.ProductCode.Contains(search) || x.ProductName.Contains(search));
        }

        var list = await query
            .OrderBy(x => x.ProductName)
            .Select(x => ToResponse(x))
            .ToListAsync();

        return Result<List<ProductResponseModel>>.Success(list);
    }

    public async Task<Result<ProductResponseModel>> GetByIdAsync(int id)
    {
        var item = await _db.Products.AsNoTracking()
            .FirstOrDefaultAsync(x => x.ProductId == id && !x.IsDeleted);

        return item is null
            ? Result<ProductResponseModel>.NotFound("Product not found.")
            : Result<ProductResponseModel>.Success(ToResponse(item));
    }

    public async Task<Result<ProductResponseModel>> CreateAsync(ProductCreateRequestModel request)
    {
        var code = request.ProductCode.Trim();
        if (await CodeExistsAsync(code))
            return Result<ProductResponseModel>.ValidationError($"Product code '{code}' already exists.");

        // Set IsActive and Unit explicitly: EF skips values equal to the CLR default
        // when the column has a DB default (see SuppliersServices.CreateAsync).
        var item = new Product
        {
            IsActive = true,
            ProductCode = code,
            ProductName = request.ProductName.Trim(),
            Unit = request.Unit.Trim(),
            UnitPrice = request.UnitPrice,
        };

        _db.Products.Add(item);
        await _db.SaveChangesAsync();

        return Result<ProductResponseModel>.Success(ToResponse(item), "Product created.");
    }

    public async Task<Result<ProductResponseModel>> UpdateAsync(int id, ProductUpdateRequestModel request)
    {
        var item = await _db.Products.FirstOrDefaultAsync(x => x.ProductId == id && !x.IsDeleted);
        if (item is null)
            return Result<ProductResponseModel>.NotFound("Product not found.");

        var code = request.ProductCode.Trim();
        if (await CodeExistsAsync(code, excludeId: id))
            return Result<ProductResponseModel>.ValidationError($"Product code '{code}' already exists.");

        item.ProductCode = code;
        item.ProductName = request.ProductName.Trim();
        item.Unit = request.Unit.Trim();
        item.UnitPrice = request.UnitPrice;
        item.IsActive = request.IsActive;
        item.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        return Result<ProductResponseModel>.Success(ToResponse(item), "Product updated.");
    }

    /// <summary>Soft delete: the row stays (existing PO lines still reference it).</summary>
    public async Task<Result<bool>> DeleteAsync(int id)
    {
        var item = await _db.Products.FirstOrDefaultAsync(x => x.ProductId == id && !x.IsDeleted);
        if (item is null)
            return Result<bool>.NotFound("Product not found.");

        item.IsDeleted = true;
        item.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        return Result<bool>.Success(true, "Product deleted.");
    }

    // The unique index covers deleted rows too, so check against all rows.
    private Task<bool> CodeExistsAsync(string code, int? excludeId = null) =>
        _db.Products.AnyAsync(x => x.ProductCode == code && x.ProductId != excludeId);

    private static ProductResponseModel ToResponse(Product x) => new()
    {
        ProductId = x.ProductId,
        ProductCode = x.ProductCode,
        ProductName = x.ProductName,
        Unit = x.Unit,
        UnitPrice = x.UnitPrice,
        IsActive = x.IsActive,
        CreatedAt = x.CreatedAt,
        UpdatedAt = x.UpdatedAt,
    };
}
