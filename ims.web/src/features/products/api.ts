import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { apiFetch } from "@/lib/api"
import type { Product, ProductCreateRequest, ProductUpdateRequest } from "./types"

const BASE = "/api/products"

export const productsApi = {
  list: (search: string) =>
    apiFetch<Product[]>(search ? `${BASE}?search=${encodeURIComponent(search)}` : BASE),
  create: (body: ProductCreateRequest) =>
    apiFetch<Product>(BASE, { method: "POST", body: JSON.stringify(body) }),
  update: (id: number, body: ProductUpdateRequest) =>
    apiFetch<void>(`${BASE}/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  remove: (id: number) => apiFetch<void>(`${BASE}/${id}`, { method: "DELETE" }),
}

const productsKey = ["products"] as const

export function useProducts(search: string) {
  return useQuery({
    queryKey: [...productsKey, search],
    queryFn: () => productsApi.list(search),
    placeholderData: keepPreviousData,
  })
}

function useInvalidateProducts() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: productsKey })
}

export function useCreateProduct() {
  const invalidate = useInvalidateProducts()
  return useMutation({ mutationFn: productsApi.create, onSuccess: invalidate })
}

export function useUpdateProduct() {
  const invalidate = useInvalidateProducts()
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: ProductUpdateRequest }) =>
      productsApi.update(id, body),
    onSuccess: invalidate,
  })
}

export function useDeleteProduct() {
  const invalidate = useInvalidateProducts()
  return useMutation({ mutationFn: productsApi.remove, onSuccess: invalidate })
}
