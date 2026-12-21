import { useDeferredValue, useState } from "react"
import { PencilIcon, PlusIcon, SearchIcon, Trash2Icon, TruckIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

import { useSuppliers } from "./api"
import { DeleteSupplierDialog } from "./DeleteSupplierDialog"
import { SupplierFormDialog } from "./SupplierFormDialog"
import type { Supplier } from "./types"

export function SuppliersPage() {
  const [search, setSearch] = useState("")
  const deferredSearch = useDeferredValue(search.trim())
  const { data: suppliers, isPending, isError, error, refetch } = useSuppliers(deferredSearch)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Supplier | undefined>()
  const [deleting, setDeleting] = useState<Supplier | null>(null)

  function openCreate() {
    setEditing(undefined)
    setFormOpen(true)
  }

  function openEdit(supplier: Supplier) {
    setEditing(supplier)
    setFormOpen(true)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Suppliers</CardTitle>
        <CardDescription>Companies you buy stock from.</CardDescription>
        <CardAction>
          <Button onClick={openCreate}>
            <PlusIcon data-icon="inline-start" />
            Add supplier
          </Button>
        </CardAction>
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        <InputGroup className="sm:max-w-sm">
          <InputGroupInput
            placeholder="Search by code, name or contact…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search suppliers"
          />
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
        </InputGroup>

        {isPending ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : isError ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>Could not load suppliers</EmptyTitle>
              <EmptyDescription>{error.message} Is the API running?</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button variant="outline" onClick={() => refetch()}>
                Try again
              </Button>
            </EmptyContent>
          </Empty>
        ) : suppliers.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <TruckIcon />
              </EmptyMedia>
              <EmptyTitle>{deferredSearch ? "No matching suppliers" : "No suppliers yet"}</EmptyTitle>
              <EmptyDescription>
                {deferredSearch ? `Nothing matches "${deferredSearch}".` : "Add your first supplier to get started."}
              </EmptyDescription>
            </EmptyHeader>
            {!deferredSearch && (
              <EmptyContent>
                <Button onClick={openCreate}>
                  <PlusIcon data-icon="inline-start" />
                  Add supplier
                </Button>
              </EmptyContent>
            )}
          </Empty>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {suppliers.map((s) => (
                <TableRow key={s.supplierId}>
                  <TableCell className="font-medium">{s.supplierCode}</TableCell>
                  <TableCell>{s.supplierName}</TableCell>
                  <TableCell className="text-muted-foreground">{s.contactPerson ?? "—"}</TableCell>
                  <TableCell className="text-muted-foreground">{s.phone ?? "—"}</TableCell>
                  <TableCell className="text-muted-foreground">{s.email ?? "—"}</TableCell>
                  <TableCell>
                    <Badge variant={s.isActive ? "secondary" : "outline"}>
                      {s.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Edit ${s.supplierName}`}
                        onClick={() => openEdit(s)}
                      >
                        <PencilIcon />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Delete ${s.supplierName}`}
                        onClick={() => setDeleting(s)}
                      >
                        <Trash2Icon />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>

      <SupplierFormDialog open={formOpen} onOpenChange={setFormOpen} supplier={editing} />
      <DeleteSupplierDialog supplier={deleting} onOpenChange={(open) => !open && setDeleting(null)} />
    </Card>
  )
}
