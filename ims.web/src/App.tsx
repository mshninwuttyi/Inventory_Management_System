import { SuppliersPage } from "@/features/suppliers/SuppliersPage"

export default function App() {
  return (
    <div className="min-h-svh bg-muted/40">
      <header className="border-b bg-background">
        <div className="mx-auto flex h-14 max-w-6xl items-center px-4">
          <span className="font-heading font-semibold">Inventory Management</span>
        </div>
      </header>
      <main className="mx-auto max-w-6xl p-4 sm:p-6">
        <SuppliersPage />
      </main>
    </div>
  )
}
