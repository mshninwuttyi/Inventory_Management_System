using System.ComponentModel.DataAnnotations;

namespace IMS.Domain.Features.Suppliers.Models;

public class SupplierResponseModel
{
    public int SupplierId { get; set; }
    public string SupplierCode { get; set; } = string.Empty;
    public string SupplierName { get; set; } = string.Empty;
    public string? ContactPerson { get; set; }
    public string? Phone { get; set; }
    public string? Email { get; set; }
    public string? Address { get; set; }
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
}

public class SupplierCreateRequestModel
{
    [Required, MaxLength(50)]
    public string SupplierCode { get; set; } = string.Empty;

    [Required, MaxLength(200)]
    public string SupplierName { get; set; } = string.Empty;

    [MaxLength(100)]
    public string? ContactPerson { get; set; }

    [MaxLength(30)]
    public string? Phone { get; set; }

    [EmailAddress, MaxLength(150)]
    public string? Email { get; set; }

    [MaxLength(500)]
    public string? Address { get; set; }
}

public class SupplierUpdateRequestModel : SupplierCreateRequestModel
{
    public bool IsActive { get; set; } = true;
}
