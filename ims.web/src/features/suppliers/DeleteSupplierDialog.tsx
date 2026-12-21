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
import { Spinner } from "@/components/ui/spinner"
import { toast } from "@/components/ui/toast"

import { useDeleteSupplier } from "./api"
import type { Supplier } from "./types"

type Props = {
  /** The supplier to delete; null keeps the dialog closed. */
  supplier: Supplier | null
  onOpenChange: (open: boolean) => void
}

export function DeleteSupplierDialog({ supplier, onOpenChange }: Props) {
  const deleteMutation = useDeleteSupplier()

  async function handleDelete() {
    if (!supplier) return
    try {
      await deleteMutation.mutateAsync(supplier.supplierId)
      toast.add({ title: "Supplier deleted", type: "success" })
      onOpenChange(false)
    } catch (error) {
      toast.add({
        title: "Could not delete supplier",
        description: error instanceof Error ? error.message : undefined,
        type: "error",
      })
    }
  }

  return (
    <AlertDialog open={supplier !== null} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete supplier?</AlertDialogTitle>
          <AlertDialogDescription>
            {supplier?.supplierName} ({supplier?.supplierCode}) will be removed from the list.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={handleDelete}
            disabled={deleteMutation.isPending}
          >
            {deleteMutation.isPending && <Spinner data-icon="inline-start" />}
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
