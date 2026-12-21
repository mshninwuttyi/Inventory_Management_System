using System.ComponentModel.DataAnnotations;

namespace IMS.Domain.Features.PurchaseOrders.Models;

/// <summary>One row in the PO list (no lines).</summary>
public class PurchaseOrderListItemModel
{
    public int PurchaseOrderId { get; set; }
    public string PoNumber { get; set; } = string.Empty;
    public int SupplierId { get; set; }
    public string SupplierName { get; set; } = string.Empty;
    public DateOnly OrderDate { get; set; }
    public DateOnly? ExpectedDate { get; set; }
    public string Status { get; set; } = string.Empty;
    public decimal TotalAmount { get; set; }
    public int ItemCount { get; set; }
}

/// <summary>A full PO with its lines.</summary>
public class PurchaseOrderDetailModel
{
    public int PurchaseOrderId { get; set; }
    public string PoNumber { get; set; } = string.Empty;
    public int SupplierId { get; set; }
    public string SupplierCode { get; set; } = string.Empty;
    public string SupplierName { get; set; } = string.Empty;
    public DateOnly OrderDate { get; set; }
    public DateOnly? ExpectedDate { get; set; }
    public string Status { get; set; } = string.Empty;
    public string? Remark { get; set; }
    public decimal TotalAmount { get; set; }
    public DateTime? SubmittedAt { get; set; }
    public DateTime? ReceivedAt { get; set; }
    public DateTime? CancelledAt { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
    public List<PurchaseOrderItemModel> Items { get; set; } = [];
}

public class PurchaseOrderItemModel
{
    public int PurchaseOrderItemId { get; set; }
    public int ProductId { get; set; }
    public string ProductCode { get; set; } = string.Empty;
    public string ProductName { get; set; } = string.Empty;
    public string Unit { get; set; } = string.Empty;
    public decimal Quantity { get; set; }
    public decimal UnitPrice { get; set; }
    public decimal LineTotal { get; set; }
}

/// <summary>Body for both create (POST) and update (PUT, Draft only).</summary>
public class PurchaseOrderSaveRequestModel
{
    [Range(1, int.MaxValue, ErrorMessage = "Supplier is required.")]
    public int SupplierId { get; set; }

    [Required]
    public DateOnly? OrderDate { get; set; }

    public DateOnly? ExpectedDate { get; set; }

    [MaxLength(500)]
    public string? Remark { get; set; }

    [Required, MinLength(1, ErrorMessage = "Add at least one item.")]
    public List<PurchaseOrderItemRequestModel> Items { get; set; } = [];
}

public class PurchaseOrderItemRequestModel
{
    [Range(1, int.MaxValue, ErrorMessage = "Product is required.")]
    public int ProductId { get; set; }

    [Range(typeof(decimal), "0.01", "9999999999999999.99", ErrorMessage = "Quantity must be greater than 0.")]
    public decimal Quantity { get; set; }

    [Range(typeof(decimal), "0", "9999999999999999.99", ErrorMessage = "Unit price cannot be negative.")]
    public decimal UnitPrice { get; set; }
}
