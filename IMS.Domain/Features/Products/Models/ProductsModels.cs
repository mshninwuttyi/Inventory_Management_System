using System.ComponentModel.DataAnnotations;

namespace IMS.Domain.Features.Products.Models;

public class ProductResponseModel
{
    public int ProductId { get; set; }
    public string ProductCode { get; set; } = string.Empty;
    public string ProductName { get; set; } = string.Empty;
    public string Unit { get; set; } = string.Empty;
    public decimal UnitPrice { get; set; }
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
}

public class ProductCreateRequestModel
{
    [Required, MaxLength(50)]
    public string ProductCode { get; set; } = string.Empty;

    [Required, MaxLength(200)]
    public string ProductName { get; set; } = string.Empty;

    [Required, MaxLength(20)]
    public string Unit { get; set; } = "pcs";

    [Range(typeof(decimal), "0", "9999999999999999.99")]
    public decimal UnitPrice { get; set; }
}

public class ProductUpdateRequestModel : ProductCreateRequestModel
{
    public bool IsActive { get; set; } = true;
}
