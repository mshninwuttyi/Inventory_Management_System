// Mirrors IMS.Domain/Features/PurchaseOrders/Models/PurchaseOrdersModels.cs

/** Must match IMS.Domain/Features/PurchaseOrders/PurchaseOrderStatus.cs */
export const PO_STATUSES = ["Draft", "Submitted", "Received", "Cancelled"] as const
export type PurchaseOrderStatus = (typeof PO_STATUSES)[number]

export type PurchaseOrderListItem = {
  purchaseOrderId: number
  poNumber: string
  supplierId: number
  supplierName: string
  orderDate: string // "yyyy-MM-dd"
  expectedDate: string | null
  status: PurchaseOrderStatus
  totalAmount: number
  itemCount: number
}

export type PurchaseOrderItem = {
  purchaseOrderItemId: number
  productId: number
  productCode: string
  productName: string
  unit: string
  quantity: number
  unitPrice: number
  lineTotal: number
}

export type PurchaseOrderDetail = {
  purchaseOrderId: number
  poNumber: string
  supplierId: number
  supplierCode: string
  supplierName: string
  orderDate: string
  expectedDate: string | null
  status: PurchaseOrderStatus
  remark: string | null
  totalAmount: number
  submittedAt: string | null
  receivedAt: string | null
  cancelledAt: string | null
  createdAt: string
  updatedAt: string | null
  items: PurchaseOrderItem[]
}

export type PurchaseOrderSaveRequest = {
  supplierId: number
  orderDate: string
  expectedDate: string | null
  remark: string | null
  items: { productId: number; quantity: number; unitPrice: number }[]
}

export type StatusAction = "submit" | "receive" | "cancel"
