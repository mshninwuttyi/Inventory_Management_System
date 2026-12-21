import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { apiFetch } from "@/lib/api"
import type { Supplier, SupplierCreateRequest, SupplierUpdateRequest } from "./types"

const BASE = "/api/suppliers"

export const suppliersApi = {
  list: (search: string) =>
    apiFetch<Supplier[]>(search ? `${BASE}?search=${encodeURIComponent(search)}` : BASE),
  create: (body: SupplierCreateRequest) =>
    apiFetch<Supplier>(BASE, { method: "POST", body: JSON.stringify(body) }),
  update: (id: number, body: SupplierUpdateRequest) =>
    apiFetch<void>(`${BASE}/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  remove: (id: number) => apiFetch<void>(`${BASE}/${id}`, { method: "DELETE" }),
}

const suppliersKey = ["suppliers"] as const

export function useSuppliers(search: string) {
  return useQuery({
    queryKey: [...suppliersKey, search],
    queryFn: () => suppliersApi.list(search),
    placeholderData: keepPreviousData, // keep the table visible while typing a search
  })
}

/** Refreshes every suppliers list after a successful change. */
function useInvalidateSuppliers() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: suppliersKey })
}

export function useCreateSupplier() {
  const invalidate = useInvalidateSuppliers()
  return useMutation({ mutationFn: suppliersApi.create, onSuccess: invalidate })
}

export function useUpdateSupplier() {
  const invalidate = useInvalidateSuppliers()
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: SupplierUpdateRequest }) =>
      suppliersApi.update(id, body),
    onSuccess: invalidate,
  })
}

export function useDeleteSupplier() {
  const invalidate = useInvalidateSuppliers()
  return useMutation({ mutationFn: suppliersApi.remove, onSuccess: invalidate })
}
