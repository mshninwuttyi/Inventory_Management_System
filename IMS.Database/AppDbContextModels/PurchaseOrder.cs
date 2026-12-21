using System;
using System.Collections.Generic;

namespace IMS.Database.AppDbContextModels;

public partial class PurchaseOrder
{
    public int PurchaseOrderId { get; set; }

    public string PoNumber { get; set; } = null!;

    public int SupplierId { get; set; }

    public DateOnly OrderDate { get; set; }

    public DateOnly? ExpectedDate { get; set; }

    public string Status { get; set; } = null!;

    public string? Remark { get; set; }

    public decimal TotalAmount { get; set; }

    public DateTime? SubmittedAt { get; set; }

    public DateTime? ReceivedAt { get; set; }

    public DateTime? CancelledAt { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime? UpdatedAt { get; set; }

    public virtual ICollection<PurchaseOrderItem> PurchaseOrderItems { get; set; } = new List<PurchaseOrderItem>();

    public virtual Supplier Supplier { get; set; } = null!;
}
