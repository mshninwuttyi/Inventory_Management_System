import { Navigate, NavLink, Route, Routes } from "react-router"

import { Button } from "@/components/ui/button"
import { ProductsPage } from "@/features/products/ProductsPage"
import { PurchaseOrderDetailPage } from "@/features/purchase-orders/PurchaseOrderDetailPage"
import { PurchaseOrderFormPage } from "@/features/purchase-orders/PurchaseOrderFormPage"
import { PurchaseOrdersPage } from "@/features/purchase-orders/PurchaseOrdersPage"
import { SuppliersPage } from "@/features/suppliers/SuppliersPage"

const navItems = [
  { to: "/purchase-orders", label: "Purchase orders" },
  { to: "/products", label: "Products" },
  { to: "/suppliers", label: "Suppliers" },
]

export default function App() {
  return (
    <div className="min-h-svh bg-muted/40">
      <header className="border-b bg-background">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-4">
          <span className="font-heading font-semibold">Inventory Management</span>
          <nav className="flex items-center gap-1" aria-label="Main">
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to}>
                {({ isActive }) => (
                  <Button
                    variant={isActive ? "secondary" : "ghost"}
                    size="sm"
                    render={<span />}
                    nativeButton={false}
                    tabIndex={-1}
                  >
                    {item.label}
                  </Button>
                )}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl p-4 sm:p-6">
        <Routes>
          <Route path="/" element={<Navigate to="/purchase-orders" replace />} />
          <Route path="/purchase-orders" element={<PurchaseOrdersPage />} />
          <Route path="/purchase-orders/new" element={<PurchaseOrderFormPage />} />
          <Route path="/purchase-orders/:id" element={<PurchaseOrderDetailPage />} />
          <Route path="/purchase-orders/:id/edit" element={<PurchaseOrderFormPage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/suppliers" element={<SuppliersPage />} />
          <Route path="*" element={<Navigate to="/purchase-orders" replace />} />
        </Routes>
      </main>
    </div>
  )
}
