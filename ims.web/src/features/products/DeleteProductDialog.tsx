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

import { useDeleteProduct } from "./api"
import type { Product } from "./types"

type Props = {
  /** The product to delete; null keeps the dialog closed. */
  product: Product | null
  onOpenChange: (open: boolean) => void
}

export function DeleteProductDialog({ product, onOpenChange }: Props) {
  const deleteMutation = useDeleteProduct()

  async function handleDelete() {
    if (!product) return
    try {
      await deleteMutation.mutateAsync(product.productId)
      toast.add({ title: "Product deleted", type: "success" })
      onOpenChange(false)
    } catch (error) {
      toast.add({
        title: "Could not delete product",
        description: error instanceof Error ? error.message : undefined,
        type: "error",
      })
    }
  }

  return (
    <AlertDialog open={product !== null} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete product?</AlertDialogTitle>
          <AlertDialogDescription>
            {product?.productName} ({product?.productCode}) will be removed from the list. Existing purchase
            orders that use it are not affected.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={handleDelete} disabled={deleteMutation.isPending}>
            {deleteMutation.isPending && <Spinner data-icon="inline-start" />}
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
