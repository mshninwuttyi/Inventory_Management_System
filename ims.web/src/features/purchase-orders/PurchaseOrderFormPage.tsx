import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Link, useNavigate, useParams } from "react-router"
import { ArrowLeftIcon, PlusIcon, Trash2Icon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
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
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/toast"
import { useProducts } from "@/features/products/api"
import { useSuppliers } from "@/features/suppliers/api"
import { formatMoney, todayIso } from "@/lib/format"

import { useCreatePurchaseOrder, usePurchaseOrder, useUpdatePurchaseOrder } from "./api"
import type { PurchaseOrderDetail, PurchaseOrderSaveRequest } from "./types"

// Mirrors the server rules in PurchaseOrdersServices.ValidateAsync.
const lineSchema = z.object({
  productId: z.number().int().min(1, "Select a product."),
  quantity: z.number({ error: "Enter a quantity." }).gt(0, "Must be more than 0."),
  unitPrice: z.number({ error: "Enter a price." }).min(0, "Can't be negative."),
})

const schema = z
  .object({
    supplierId: z.number().int().min(1, "Select a supplier."),
    orderDate: z.string().min(1, "Order date is required."),
    expectedDate: z.string(),
    remark: z.string().trim().max(500),
    items: z.array(lineSchema).min(1, "Add at least one item."),
  })
  .superRefine((v, ctx) => {
    if (v.expectedDate && v.expectedDate < v.orderDate) {
      ctx.addIssue({ code: "custom", path: ["expectedDate"], message: "Can't be before the order date." })
    }
    const seen = new Set<number>()
    v.items.forEach((item, i) => {
      if (item.productId && seen.has(item.productId)) {
        ctx.addIssue({ code: "custom", path: ["items", i, "productId"], message: "Already on this order." })
      }
      seen.add(item.productId)
    })
  })

type FormValues = z.infer<typeof schema>
type Line = FormValues["items"][number]

/** What the comboboxes show and select. */
type Option = { id: number; label: string }
type ProductOption = Option & { unit: string; unitPrice: number }

const newLine = (): Line => ({ productId: 0, quantity: 1, unitPrice: 0 })

/** Route: /purchase-orders/new and /purchase-orders/:id/edit */
export function PurchaseOrderFormPage() {
  const { id } = useParams()
  const poId = id ? Number(id) : undefined
  const existing = usePurchaseOrder(poId ?? 0)

  if (poId === undefined) return <PurchaseOrderForm />

  if (existing.isPending) return <Skeleton className="h-96 w-full" />

  if (existing.isError || existing.data.status !== "Draft") {
    return (
      <Empty className="border bg-background">
        <EmptyHeader>
          <EmptyTitle>{existing.isError ? "Could not load purchase order" : "This order can't be edited"}</EmptyTitle>
          <EmptyDescription>
            {existing.isError
              ? existing.error.message
              : `${existing.data.poNumber} is ${existing.data.status}. Only Draft orders can be edited.`}
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline" render={<Link to={`/purchase-orders/${poId}`} />} nativeButton={false}>
            Back to order
          </Button>
        </EmptyContent>
      </Empty>
    )
  }

  return <PurchaseOrderForm po={existing.data} />
}

function toFormValues(po?: PurchaseOrderDetail): FormValues {
  if (!po) {
    return { supplierId: 0, orderDate: todayIso(), expectedDate: "", remark: "", items: [newLine()] }
  }
  return {
    supplierId: po.supplierId,
    orderDate: po.orderDate,
    expectedDate: po.expectedDate ?? "",
    remark: po.remark ?? "",
    items: po.items.map((i) => ({ productId: i.productId, quantity: i.quantity, unitPrice: i.unitPrice })),
  }
}

function toRequest(v: FormValues): PurchaseOrderSaveRequest {
  return {
    supplierId: v.supplierId,
    orderDate: v.orderDate,
    expectedDate: v.expectedDate || null,
    remark: v.remark.trim() || null,
    items: v.items.map((i) => ({ productId: i.productId, quantity: i.quantity, unitPrice: i.unitPrice })),
  }
}

function PurchaseOrderForm({ po }: { po?: PurchaseOrderDetail }) {
  const isEdit = po !== undefined
  const navigate = useNavigate()
  const createMutation = useCreatePurchaseOrder()
  const updateMutation = useUpdatePurchaseOrder()
  const isPending = createMutation.isPending || updateMutation.isPending

  const suppliers = useSuppliers("")
  const products = useProducts("")

  // Only active suppliers/products can be chosen. When editing, keep the current
  // supplier/products visible even if inactive now (the server will explain on save).
  const supplierOptions: Option[] = (suppliers.data ?? [])
    .filter((s) => s.isActive || s.supplierId === po?.supplierId)
    .map((s) => ({ id: s.supplierId, label: `${s.supplierCode} · ${s.supplierName}` }))

  const productOptions: ProductOption[] = (products.data ?? [])
    .filter((p) => p.isActive || po?.items.some((i) => i.productId === p.productId))
    .map((p) => ({
      id: p.productId,
      label: `${p.productCode} · ${p.productName}`,
      unit: p.unit,
      unitPrice: p.unitPrice,
    }))

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: toFormValues(po),
  })
  const { fields, append, remove } = useFieldArray({ control: form.control, name: "items" })
  const lines = useWatch({ control: form.control, name: "items" })

  const lineTotal = (line?: Line) =>
    Number.isFinite(line?.quantity) && Number.isFinite(line?.unitPrice) ? line!.quantity * line!.unitPrice : 0
  const total = lines.reduce((sum, line) => sum + lineTotal(line), 0)

  const backTo = isEdit ? `/purchase-orders/${po.purchaseOrderId}` : "/purchase-orders"

  async function onSubmit(values: FormValues) {
    try {
      if (isEdit) {
        await updateMutation.mutateAsync({ id: po.purchaseOrderId, body: toRequest(values) })
        toast.add({ title: `${po.poNumber} updated`, type: "success" })
        navigate(`/purchase-orders/${po.purchaseOrderId}`)
      } else {
        const created = await createMutation.mutateAsync(toRequest(values))
        toast.add({ title: `${created.poNumber} created`, description: "Saved as Draft.", type: "success" })
        navigate(`/purchase-orders/${created.purchaseOrderId}`)
      }
    } catch (error) {
      toast.add({
        title: isEdit ? "Could not update purchase order" : "Could not create purchase order",
        description: error instanceof Error ? error.message : undefined,
        type: "error",
      })
    }
  }

  const { errors } = form.formState
  const itemsError = errors.items?.message ?? errors.items?.root?.message

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <Card>
        <CardHeader>
          <CardTitle>{isEdit ? `Edit ${po.poNumber}` : "New purchase order"}</CardTitle>
          <CardDescription>
            {isEdit ? "Only Draft orders can be edited." : "The order is saved as Draft. Submit it when it's ready."}
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-6">
          <FieldGroup>
            <div className="grid gap-4 md:grid-cols-[2fr_1fr_1fr]">
              <Controller
                control={form.control}
                name="supplierId"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid || undefined}>
                    <FieldLabel htmlFor="supplier">Supplier</FieldLabel>
                    <Combobox
                      items={supplierOptions}
                      value={supplierOptions.find((o) => o.id === field.value) ?? null}
                      onValueChange={(option: Option | null) => field.onChange(option?.id ?? 0)}
                      itemToStringLabel={(option: Option) => option.label}
                      isItemEqualToValue={(a: Option, b: Option) => a.id === b.id}
                    >
                      <ComboboxInput
                        id="supplier"
                        placeholder={suppliers.isPending ? "Loading suppliers…" : "Select a supplier"}
                        aria-invalid={fieldState.invalid || undefined}
                        onBlur={field.onBlur}
                      />
                      <ComboboxContent>
                        <ComboboxEmpty>No active suppliers found.</ComboboxEmpty>
                        <ComboboxList>
                          {(option: Option) => (
                            <ComboboxItem key={option.id} value={option}>
                              {option.label}
                            </ComboboxItem>
                          )}
                        </ComboboxList>
                      </ComboboxContent>
                    </Combobox>
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />

              <Field data-invalid={!!errors.orderDate || undefined}>
                <FieldLabel htmlFor="orderDate">Order date</FieldLabel>
                <Input
                  id="orderDate"
                  type="date"
                  aria-invalid={!!errors.orderDate || undefined}
                  {...form.register("orderDate")}
                />
                <FieldError errors={[errors.orderDate]} />
              </Field>

              <Field data-invalid={!!errors.expectedDate || undefined}>
                <FieldLabel htmlFor="expectedDate">Expected date</FieldLabel>
                <Input
                  id="expectedDate"
                  type="date"
                  aria-invalid={!!errors.expectedDate || undefined}
                  {...form.register("expectedDate", { deps: ["orderDate"] })}
                />
                <FieldError errors={[errors.expectedDate]} />
              </Field>
            </div>

            <Field data-invalid={!!errors.remark || undefined}>
              <FieldLabel htmlFor="remark">Remark</FieldLabel>
              <Textarea
                id="remark"
                rows={2}
                placeholder="Optional note for this order"
                aria-invalid={!!errors.remark || undefined}
                {...form.register("remark")}
              />
              <FieldError errors={[errors.remark]} />
            </Field>
          </FieldGroup>

          <Separator />

          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-heading font-medium">Items</h3>
              <Button type="button" variant="outline" size="sm" onClick={() => append(newLine())}>
                <PlusIcon data-icon="inline-start" />
                Add line
              </Button>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="min-w-64">Product</TableHead>
                  <TableHead className="w-28">Quantity</TableHead>
                  <TableHead className="w-36">Unit price</TableHead>
                  <TableHead className="w-36 text-right">Line total</TableHead>
                  <TableHead className="w-12">
                    <span className="sr-only">Remove</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {fields.map((row, index) => {
                  const lineErrors = errors.items?.[index]
                  // Products already used on other lines are hidden from this line's list.
                  const usedElsewhere = new Set(
                    lines.filter((_, i) => i !== index).map((l) => l?.productId),
                  )
                  const options = productOptions.filter((o) => !usedElsewhere.has(o.id))
                  const unit = productOptions.find((o) => o.id === lines[index]?.productId)?.unit

                  return (
                    <TableRow key={row.id} className="align-top">
                      <TableCell>
                        <Controller
                          control={form.control}
                          name={`items.${index}.productId`}
                          render={({ field, fieldState }) => (
                            <Field data-invalid={fieldState.invalid || undefined}>
                              <FieldLabel htmlFor={`product-${index}`} className="sr-only">
                                Product
                              </FieldLabel>
                              <Combobox
                                items={options}
                                value={productOptions.find((o) => o.id === field.value) ?? null}
                                onValueChange={(option: ProductOption | null) => {
                                  field.onChange(option?.id ?? 0)
                                  // Default the price from the product; it can still be changed.
                                  if (option) form.setValue(`items.${index}.unitPrice`, option.unitPrice)
                                }}
                                itemToStringLabel={(option: ProductOption) => option.label}
                                isItemEqualToValue={(a: ProductOption, b: ProductOption) => a.id === b.id}
                              >
                                <ComboboxInput
                                  id={`product-${index}`}
                                  placeholder={products.isPending ? "Loading products…" : "Select a product"}
                                  aria-invalid={fieldState.invalid || undefined}
                                  onBlur={field.onBlur}
                                />
                                <ComboboxContent>
                                  <ComboboxEmpty>No products available.</ComboboxEmpty>
                                  <ComboboxList>
                                    {(option: ProductOption) => (
                                      <ComboboxItem key={option.id} value={option}>
                                        {option.label}
                                      </ComboboxItem>
                                    )}
                                  </ComboboxList>
                                </ComboboxContent>
                              </Combobox>
                              <FieldError errors={[fieldState.error]} />
                            </Field>
                          )}
                        />
                      </TableCell>

                      <TableCell>
                        <Field data-invalid={!!lineErrors?.quantity || undefined}>
                          <FieldLabel htmlFor={`qty-${index}`} className="sr-only">
                            Quantity{unit ? ` (${unit})` : ""}
                          </FieldLabel>
                          <Input
                            id={`qty-${index}`}
                            type="number"
                            min={0}
                            step="0.01"
                            inputMode="decimal"
                            aria-invalid={!!lineErrors?.quantity || undefined}
                            {...form.register(`items.${index}.quantity`, { valueAsNumber: true })}
                          />
                          <FieldError errors={[lineErrors?.quantity]} />
                        </Field>
                      </TableCell>

                      <TableCell>
                        <Field data-invalid={!!lineErrors?.unitPrice || undefined}>
                          <FieldLabel htmlFor={`price-${index}`} className="sr-only">
                            Unit price
                          </FieldLabel>
                          <Input
                            id={`price-${index}`}
                            type="number"
                            min={0}
                            step="0.01"
                            inputMode="decimal"
                            aria-invalid={!!lineErrors?.unitPrice || undefined}
                            {...form.register(`items.${index}.unitPrice`, { valueAsNumber: true })}
                          />
                          <FieldError errors={[lineErrors?.unitPrice]} />
                        </Field>
                      </TableCell>

                      <TableCell className="pt-4 text-right tabular-nums">
                        {formatMoney(lineTotal(lines[index]))}
                      </TableCell>

                      <TableCell>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Remove line ${index + 1}`}
                          onClick={() => remove(index)}
                        >
                          <Trash2Icon />
                        </Button>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell colSpan={3} className="text-right font-medium">
                    Total
                  </TableCell>
                  <TableCell className="text-right font-medium tabular-nums">{formatMoney(total)}</TableCell>
                  <TableCell />
                </TableRow>
              </TableFooter>
            </Table>

            {itemsError && <FieldError>{itemsError}</FieldError>}
          </div>
        </CardContent>

        <CardFooter className="justify-end gap-2">
          <Button variant="outline" render={<Link to={backTo} />} nativeButton={false}>
            <ArrowLeftIcon data-icon="inline-start" />
            Cancel
          </Button>
          <Button type="submit" disabled={isPending}>
            {isPending && <Spinner data-icon="inline-start" />}
            {isEdit ? "Save changes" : "Create purchase order"}
          </Button>
        </CardFooter>
      </Card>
    </form>
  )
}
