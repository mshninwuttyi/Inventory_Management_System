import { Badge } from "@/components/ui/badge"

import type { PurchaseOrderStatus } from "./types"

const variants = {
  Draft: "outline",
  Submitted: "default",
  Received: "secondary",
  Cancelled: "destructive",
} as const satisfies Record<PurchaseOrderStatus, "outline" | "default" | "secondary" | "destructive">

export function StatusBadge({ status }: { status: PurchaseOrderStatus }) {
  return <Badge variant={variants[status]}>{status}</Badge>
}
