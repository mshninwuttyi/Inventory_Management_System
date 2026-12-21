import { useEffect } from "react"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { toast } from "@/components/ui/toast"

import { useCreateProduct, useUpdateProduct } from "./api"
import type { Product } from "./types"

// Limits match the Products table (IMS.Database/Scripts/002_Create_Products.sql).
const schema = z.object({
  productCode: z.string().trim().min(1, "Code is required.").max(50),
  productName: z.string().trim().min(1, "Name is required.").max(200),
  unit: z.string().trim().min(1, "Unit is required.").max(20),
  unitPrice: z
    .number({ error: "Enter a price." })
    .min(0, "Price cannot be negative.")
    .max(9_999_999_999_999, "Price is too large."),
  isActive: z.boolean(),
})

type FormValues = z.infer<typeof schema>

const emptyValues: FormValues = {
  productCode: "",
  productName: "",
  unit: "pcs",
  unitPrice: 0,
  isActive: true,
}

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The product to edit; omit to create a new one. */
  product?: Product
}

export function ProductFormDialog({ open, onOpenChange, product }: Props) {
  const isEdit = product !== undefined
  const createMutation = useCreateProduct()
  const updateMutation = useUpdateProduct()
  const isPending = createMutation.isPending || updateMutation.isPending

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: emptyValues,
  })

  useEffect(() => {
    if (!open) return
    form.reset(
      product
        ? {
            productCode: product.productCode,
            productName: product.productName,
            unit: product.unit,
            unitPrice: product.unitPrice,
            isActive: product.isActive,
          }
        : emptyValues,
    )
  }, [open, product, form])

  async function onSubmit(values: FormValues) {
    const body = {
      productCode: values.productCode,
      productName: values.productName,
      unit: values.unit,
      unitPrice: values.unitPrice,
    }
    try {
      if (isEdit) {
        await updateMutation.mutateAsync({
          id: product.productId,
          body: { ...body, isActive: values.isActive },
        })
        toast.add({ title: "Product updated", type: "success" })
      } else {
        await createMutation.mutateAsync(body)
        toast.add({ title: "Product created", type: "success" })
      }
      onOpenChange(false)
    } catch (error) {
      toast.add({
        title: isEdit ? "Could not update product" : "Could not create product",
        description: error instanceof Error ? error.message : undefined,
        type: "error",
      })
    }
  }

  const { errors } = form.formState

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-6" noValidate>
          <DialogHeader>
            <DialogTitle>{isEdit ? "Edit product" : "Add product"}</DialogTitle>
            <DialogDescription>
              {isEdit ? `Update the details for ${product.productName}.` : "Enter the new product's details."}
            </DialogDescription>
          </DialogHeader>

          <FieldGroup>
            <div className="grid gap-4 sm:grid-cols-[1fr_2fr]">
              <Field data-invalid={!!errors.productCode || undefined}>
                <FieldLabel htmlFor="productCode">Code</FieldLabel>
                <Input
                  id="productCode"
                  placeholder="PRD-001"
                  aria-invalid={!!errors.productCode || undefined}
                  {...form.register("productCode")}
                />
                <FieldError errors={[errors.productCode]} />
              </Field>
              <Field data-invalid={!!errors.productName || undefined}>
                <FieldLabel htmlFor="productName">Name</FieldLabel>
                <Input
                  id="productName"
                  placeholder="Rice 50kg"
                  aria-invalid={!!errors.productName || undefined}
                  {...form.register("productName")}
                />
                <FieldError errors={[errors.productName]} />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={!!errors.unit || undefined}>
                <FieldLabel htmlFor="unit">Unit</FieldLabel>
                <Input
                  id="unit"
                  placeholder="pcs, kg, box…"
                  aria-invalid={!!errors.unit || undefined}
                  {...form.register("unit")}
                />
                <FieldError errors={[errors.unit]} />
              </Field>
              <Field data-invalid={!!errors.unitPrice || undefined}>
                <FieldLabel htmlFor="unitPrice">Unit price</FieldLabel>
                <Input
                  id="unitPrice"
                  type="number"
                  min={0}
                  step="0.01"
                  inputMode="decimal"
                  aria-invalid={!!errors.unitPrice || undefined}
                  {...form.register("unitPrice", { valueAsNumber: true })}
                />
                <FieldDescription>Default price when added to a purchase order.</FieldDescription>
                <FieldError errors={[errors.unitPrice]} />
              </Field>
            </div>

            {isEdit && (
              <Controller
                control={form.control}
                name="isActive"
                render={({ field }) => (
                  <Field orientation="horizontal">
                    <FieldContent>
                      <FieldLabel htmlFor="isActive">Active</FieldLabel>
                      <FieldDescription>Inactive products can't be added to new purchase orders.</FieldDescription>
                    </FieldContent>
                    <Switch id="isActive" checked={field.value} onCheckedChange={field.onChange} />
                  </Field>
                )}
              />
            )}
          </FieldGroup>

          <DialogFooter>
            <DialogClose render={<Button variant="outline" type="button" />}>Cancel</DialogClose>
            <Button type="submit" disabled={isPending}>
              {isPending && <Spinner data-icon="inline-start" />}
              {isEdit ? "Save changes" : "Create product"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
