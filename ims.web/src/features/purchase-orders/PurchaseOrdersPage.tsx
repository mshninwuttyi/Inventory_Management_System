import { useDeferredValue, useState } from "react"
import { Link } from "react-router"
import { ClipboardListIcon, PlusIcon, SearchIcon } from "lucide-react"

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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { formatDate, formatMoney } from "@/lib/format"

import { usePurchaseOrders } from "./api"
import { StatusBadge } from "./StatusBadge"
import { PO_STATUSES, type PurchaseOrderStatus } from "./types"

type Filter = "All" | PurchaseOrderStatus

export function PurchaseOrdersPage() {
  const [search, setSearch] = useState("")
  const [filter, setFilter] = useState<Filter>("All")
  const deferredSearch = useDeferredValue(search.trim())
  const status = filter === "All" ? null : filter

  const { data: orders, isPending, isError, error, refetch } = usePurchaseOrders(deferredSearch, status)
  const isFiltered = deferredSearch !== "" || status !== null

  return (
    <Card>
      <CardHeader>
        <CardTitle>Purchase orders</CardTitle>
        <CardDescription>Orders sent to suppliers: Draft → Submitted → Received.</CardDescription>
        <CardAction>
          <Button render={<Link to="/purchase-orders/new" />} nativeButton={false}>
            <PlusIcon data-icon="inline-start" />
            New purchase order
          </Button>
        </CardAction>
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <InputGroup className="sm:max-w-sm">
            <InputGroupInput
              placeholder="Search by PO number or supplier…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search purchase orders"
            />
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
          </InputGroup>

          <ToggleGroup
            variant="outline"
            size="sm"
            value={[filter]}
            // Single select: ignore the empty array you get when clicking the active item again.
            onValueChange={(value) => value.length > 0 && setFilter(value[0] as Filter)}
            aria-label="Filter by status"
          >
            {(["All", ...PO_STATUSES] as const).map((s) => (
              <ToggleGroupItem key={s} value={s}>
                {s}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>

        {isPending ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : isError ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>Could not load purchase orders</EmptyTitle>
              <EmptyDescription>{error.message} Is the API running?</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button variant="outline" onClick={() => refetch()}>
                Try again
              </Button>
            </EmptyContent>
          </Empty>
        ) : orders.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ClipboardListIcon />
              </EmptyMedia>
              <EmptyTitle>{isFiltered ? "No matching purchase orders" : "No purchase orders yet"}</EmptyTitle>
              <EmptyDescription>
                {isFiltered
                  ? "Try a different search or status."
                  : "Create your first purchase order to order stock from a supplier."}
              </EmptyDescription>
            </EmptyHeader>
            {!isFiltered && (
              <EmptyContent>
                <Button render={<Link to="/purchase-orders/new" />} nativeButton={false}>
                  <PlusIcon data-icon="inline-start" />
                  New purchase order
                </Button>
              </EmptyContent>
            )}
          </Empty>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>PO number</TableHead>
                <TableHead>Supplier</TableHead>
                <TableHead>Order date</TableHead>
                <TableHead>Expected</TableHead>
                <TableHead className="text-right">Items</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((po) => (
                <TableRow key={po.purchaseOrderId}>
                  <TableCell className="font-medium">
                    <Link to={`/purchase-orders/${po.purchaseOrderId}`} className="underline-offset-4 hover:underline">
                      {po.poNumber}
                    </Link>
                  </TableCell>
                  <TableCell>{po.supplierName}</TableCell>
                  <TableCell className="text-muted-foreground">{formatDate(po.orderDate)}</TableCell>
                  <TableCell className="text-muted-foreground">{formatDate(po.expectedDate)}</TableCell>
                  <TableCell className="text-right tabular-nums">{po.itemCount}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatMoney(po.totalAmount)}</TableCell>
                  <TableCell>
                    <StatusBadge status={po.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}
