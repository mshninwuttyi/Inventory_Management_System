import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { apiFetch } from "@/lib/api"
import type {
  PurchaseOrderDetail,
  PurchaseOrderListItem,
  PurchaseOrderSaveRequest,
  PurchaseOrderStatus,
  StatusAction,
} from "./types"

const BASE = "/api/purchaseorders"

export const purchaseOrdersApi = {
  list: (search: string, status: PurchaseOrderStatus | null) => {
    const params = new URLSearchParams()
    if (search) params.set("search", search)
    if (status) params.set("status", status)
    const qs = params.toString()
    return apiFetch<PurchaseOrderListItem[]>(qs ? `${BASE}?${qs}` : BASE)
  },
  get: (id: number) => apiFetch<PurchaseOrderDetail>(`${BASE}/${id}`),
  create: (body: PurchaseOrderSaveRequest) =>
    apiFetch<PurchaseOrderDetail>(BASE, { method: "POST", body: JSON.stringify(body) }),
  update: (id: number, body: PurchaseOrderSaveRequest) =>
    apiFetch<void>(`${BASE}/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  remove: (id: number) => apiFetch<void>(`${BASE}/${id}`, { method: "DELETE" }),
  changeStatus: (id: number, action: StatusAction) =>
    apiFetch<PurchaseOrderDetail>(`${BASE}/${id}/${action}`, { method: "POST" }),
}

const poKey = ["purchase-orders"] as const

export function usePurchaseOrders(search: string, status: PurchaseOrderStatus | null) {
  return useQuery({
    queryKey: [...poKey, "list", search, status],
    queryFn: () => purchaseOrdersApi.list(search, status),
    placeholderData: keepPreviousData,
  })
}

export function usePurchaseOrder(id: number) {
  return useQuery({
    queryKey: [...poKey, "detail", id],
    queryFn: () => purchaseOrdersApi.get(id),
    enabled: Number.isInteger(id) && id > 0,
  })
}

/** Refreshes PO lists and details after any change. */
function useInvalidatePurchaseOrders() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: poKey })
}

export function useCreatePurchaseOrder() {
  const invalidate = useInvalidatePurchaseOrders()
  return useMutation({ mutationFn: purchaseOrdersApi.create, onSuccess: invalidate })
}

export function useUpdatePurchaseOrder() {
  const invalidate = useInvalidatePurchaseOrders()
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: PurchaseOrderSaveRequest }) =>
      purchaseOrdersApi.update(id, body),
    onSuccess: invalidate,
  })
}

export function useDeletePurchaseOrder() {
  const invalidate = useInvalidatePurchaseOrders()
  return useMutation({ mutationFn: purchaseOrdersApi.remove, onSuccess: invalidate })
}

export function useChangePurchaseOrderStatus() {
  const invalidate = useInvalidatePurchaseOrders()
  return useMutation({
    mutationFn: ({ id, action }: { id: number; action: StatusAction }) =>
      purchaseOrdersApi.changeStatus(id, action),
    onSuccess: invalidate,
  })
}
