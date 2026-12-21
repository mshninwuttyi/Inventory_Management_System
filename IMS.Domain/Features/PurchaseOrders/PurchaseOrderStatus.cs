namespace IMS.Domain.Features.PurchaseOrders;

/// <summary>
/// PO statuses, stored as text. Must match CK_PurchaseOrders_Status in
/// IMS.Database/Scripts/003_Create_PurchaseOrders.sql.
/// Flow: Draft → Submitted → Received; Draft or Submitted → Cancelled.
/// </summary>
public static class PurchaseOrderStatus
{
    public const string Draft = "Draft";
    public const string Submitted = "Submitted";
    public const string Received = "Received";
    public const string Cancelled = "Cancelled";

    public static readonly string[] All = [Draft, Submitted, Received, Cancelled];
}
