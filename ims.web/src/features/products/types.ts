// Mirrors IMS.Domain/Features/Products/Models/ProductsModels.cs

export type Product = {
  productId: number
  productCode: string
  productName: string
  unit: string
  unitPrice: number
  isActive: boolean
  createdAt: string
  updatedAt: string | null
}

export type ProductCreateRequest = {
  productCode: string
  productName: string
  unit: string
  unitPrice: number
}

export type ProductUpdateRequest = ProductCreateRequest & {
  isActive: boolean
}
