import { useState, type ReactNode } from "react"
import { Link, useNavigate, useParams } from "react-router"
import { ArrowLeftIcon, CheckIcon, PackageCheckIcon, PencilIcon, SendIcon, Trash2Icon, XIcon } from "lucide-react"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { toast } from "@/components/ui/toast"
import { formatDate, formatDateTime, formatMoney, formatQty } from "@/lib/format"

import { useChangePurchaseOrderStatus, useDeletePurchaseOrder, usePurchaseOrder } from "./api"
import { StatusBadge } from "./StatusBadge"
import type { PurchaseOrderDetail, StatusAction } from "./types"

type Action = StatusAction | "delete"

const actionText: Record<
  Action,
  { title: string; description: string; confirm: string; done: string; destructive?: boolean }
> = {
  submit: {
    title: "Submit purchase order?",
    description: "After submitting, the order can no longer be edited or deleted.",
    confirm: "Submit",
    done: "submitted",
  },
  receive: {
    title: "Mark as received?",
    description: "Confirms that all items on this order have arrived from the supplier.",
    confirm: "Mark received",
    done: "marked as received",
  },
  cancel: {
    title: "Cancel purchase order?",
    description: "The order stays in the list as Cancelled. This can't be undone.",
    confirm: "Cancel order",
    done: "cancelled",
    destructive: true,
  },
  delete: {
    title: "Delete purchase order?",
    description: "This draft and its lines will be permanently deleted.",
    confirm: "Delete",
    done: "deleted",
    destructive: true,
  },
}

/** Route: /purchase-orders/:id */
export function PurchaseOrderDetailPage() {
  const { id } = useParams()
  const poId = Number(id)
  const { data: po, isPending, isError, error } = usePurchaseOrder(poId)

  if (isPending) return <Skeleton className="h-96 w-full" />

  if (isError) {
    return (
      <Empty className="border bg-background">
        <EmptyHeader>
          <EmptyTitle>Could not load purchase order</EmptyTitle>
          <EmptyDescription>{error.message}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline" render={<Link to="/purchase-orders" />} nativeButton={false}>
            <ArrowLeftIcon data-icon="inline-start" />
            All purchase orders
          </Button>
        </EmptyContent>
      </Empty>
    )
  }

  return <PurchaseOrderDetail po={po} />
}

function PurchaseOrderDetail({ po }: { po: PurchaseOrderDetail }) {
  const navigate = useNavigate()
  const statusMutation = useChangePurchaseOrderStatus()
  const deleteMutation = useDeletePurchaseOrder()
  const [confirming, setConfirming] = useState<Action | null>(null)
  const isWorking = statusMutation.isPending || deleteMutation.isPending

  const isDraft = po.status === "Draft"
  const isSubmitted = po.status === "Submitted"

  async function runAction(action: Action) {
    try {
      if (action === "delete") {
        await deleteMutation.mutateAsync(po.purchaseOrderId)
        navigate("/purchase-orders")
      } else {
        await statusMutation.mutateAsync({ id: po.purchaseOrderId, action })
      }
      toast.add({ title: `${po.poNumber} ${actionText[action].done}`, type: "success" })
      setConfirming(null)
    } catch (error) {
      toast.add({
        title: `Could not ${actionText[action].confirm.toLowerCase()}`,
        description: error instanceof Error ? error.message : undefined,
        type: "error",
      })
    }
  }

  const confirm = confirming ? actionText[confirming] : null

  return (
    <div className="flex flex-col gap-4">
      <div>
        <Button variant="ghost" size="sm" render={<Link to="/purchase-orders" />} nativeButton={false}>
          <ArrowLeftIcon data-icon="inline-start" />
          All purchase orders
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {po.poNumber}
            <StatusBadge status={po.status} />
          </CardTitle>
          <CardDescription>
            {po.supplierCode} · {po.supplierName}
          </CardDescription>
          <CardAction className="flex flex-wrap justify-end gap-2">
            {isDraft && (
              <>
                <Button
                  variant="outline"
                  render={<Link to={`/purchase-orders/${po.purchaseOrderId}/edit`} />}
                  nativeButton={false}
                >
                  <PencilIcon data-icon="inline-start" />
                  Edit
                </Button>
                <Button onClick={() => setConfirming("submit")}>
                  <SendIcon data-icon="inline-start" />
                  Submit
                </Button>
              </>
            )}
            {isSubmitted && (
              <Button onClick={() => setConfirming("receive")}>
                <PackageCheckIcon data-icon="inline-start" />
                Mark received
              </Button>
            )}
            {(isDraft || isSubmitted) && (
              <Button variant="outline" onClick={() => setConfirming("cancel")}>
                <XIcon data-icon="inline-start" />
                Cancel order
              </Button>
            )}
            {isDraft && (
              <Button variant="ghost" size="icon" aria-label="Delete draft" onClick={() => setConfirming("delete")}>
                <Trash2Icon />
              </Button>
            )}
          </CardAction>
        </CardHeader>

        <CardContent className="flex flex-col gap-6">
          <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <Info label="Order date">{formatDate(po.orderDate)}</Info>
            <Info label="Expected date">{formatDate(po.expectedDate)}</Info>
            <Info label="Created">{formatDateTime(po.createdAt)}</Info>
            {po.submittedAt && <Info label="Submitted">{formatDateTime(po.submittedAt)}</Info>}
            {po.receivedAt && <Info label="Received">{formatDateTime(po.receivedAt)}</Info>}
            {po.cancelledAt && <Info label="Cancelled">{formatDateTime(po.cancelledAt)}</Info>}
            {po.remark && (
              <div className="flex flex-col gap-1 sm:col-span-2 lg:col-span-4">
                <dt className="text-muted-foreground">Remark</dt>
                <dd className="whitespace-pre-line">{po.remark}</dd>
              </div>
            )}
          </dl>

          <Separator />

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead className="text-right">Quantity</TableHead>
                <TableHead className="text-right">Unit price</TableHead>
                <TableHead className="text-right">Line total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {po.items.map((item) => (
                <TableRow key={item.purchaseOrderItemId}>
                  <TableCell>
                    <span className="font-medium">{item.productCode}</span>
                    <span className="text-muted-foreground"> · {item.productName}</span>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatQty(item.quantity)} <span className="text-muted-foreground">{item.unit}</span>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{formatMoney(item.unitPrice)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatMoney(item.lineTotal)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell colSpan={3} className="text-right font-medium">
                  Total
                </TableCell>
                <TableCell className="text-right font-medium tabular-nums">{formatMoney(po.totalAmount)}</TableCell>
              </TableRow>
            </TableFooter>
          </Table>
        </CardContent>
      </Card>

      <AlertDialog open={confirming !== null} onOpenChange={(open) => !open && setConfirming(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirm?.title}</AlertDialogTitle>
            <AlertDialogDescription>
              {po.poNumber} · {confirm?.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Back</AlertDialogCancel>
            <AlertDialogAction
              variant={confirm?.destructive ? "destructive" : "default"}
              disabled={isWorking}
              onClick={() => confirming && runAction(confirming)}
            >
              {isWorking ? <Spinner data-icon="inline-start" /> : <CheckIcon data-icon="inline-start" />}
              {confirm?.confirm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-muted-foreground">{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}
