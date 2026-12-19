// Mirrors IMS.Domain/Features/Suppliers/Models/SuppliersModels.cs

export type Supplier = {
  supplierId: number
  supplierCode: string
  supplierName: string
  contactPerson: string | null
  phone: string | null
  email: string | null
  address: string | null
  isActive: boolean
  createdAt: string
  updatedAt: string | null
}

export type SupplierCreateRequest = {
  supplierCode: string
  supplierName: string
  contactPerson: string | null
  phone: string | null
  email: string | null
  address: string | null
}

export type SupplierUpdateRequest = SupplierCreateRequest & {
  isActive: boolean
}
