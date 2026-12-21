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
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/toast"

import { useCreateSupplier, useUpdateSupplier } from "./api"
import type { Supplier, SupplierCreateRequest } from "./types"

// Limits match the Suppliers table (IMS.Database/Scripts/001_Create_Suppliers.sql).
const schema = z.object({
  supplierCode: z.string().trim().min(1, "Code is required.").max(50),
  supplierName: z.string().trim().min(1, "Name is required.").max(200),
  contactPerson: z.string().trim().max(100),
  phone: z.string().trim().max(30),
  email: z.union([z.literal(""), z.email("Enter a valid email.").max(150)]),
  address: z.string().trim().max(500),
  isActive: z.boolean(),
})

type FormValues = z.infer<typeof schema>

const emptyValues: FormValues = {
  supplierCode: "",
  supplierName: "",
  contactPerson: "",
  phone: "",
  email: "",
  address: "",
  isActive: true,
}

function toFormValues(s: Supplier): FormValues {
  return {
    supplierCode: s.supplierCode,
    supplierName: s.supplierName,
    contactPerson: s.contactPerson ?? "",
    phone: s.phone ?? "",
    email: s.email ?? "",
    address: s.address ?? "",
    isActive: s.isActive,
  }
}

/** Optional text fields are sent as null when left empty. */
function toRequest(v: FormValues): SupplierCreateRequest {
  const orNull = (s: string) => (s.trim() === "" ? null : s.trim())
  return {
    supplierCode: v.supplierCode,
    supplierName: v.supplierName,
    contactPerson: orNull(v.contactPerson),
    phone: orNull(v.phone),
    email: orNull(v.email),
    address: orNull(v.address),
  }
}

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The supplier to edit; omit to create a new one. */
  supplier?: Supplier
}

export function SupplierFormDialog({ open, onOpenChange, supplier }: Props) {
  const isEdit = supplier !== undefined
  const createMutation = useCreateSupplier()
  const updateMutation = useUpdateSupplier()
  const isPending = createMutation.isPending || updateMutation.isPending

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: emptyValues,
  })

  // Load the selected supplier (or blank values) each time the dialog opens.
  useEffect(() => {
    if (open) form.reset(supplier ? toFormValues(supplier) : emptyValues)
  }, [open, supplier, form])

  async function onSubmit(values: FormValues) {
    try {
      if (isEdit) {
        await updateMutation.mutateAsync({
          id: supplier.supplierId,
          body: { ...toRequest(values), isActive: values.isActive },
        })
        toast.add({ title: "Supplier updated", type: "success" })
      } else {
        await createMutation.mutateAsync(toRequest(values))
        toast.add({ title: "Supplier created", type: "success" })
      }
      onOpenChange(false)
    } catch (error) {
      toast.add({
        title: isEdit ? "Could not update supplier" : "Could not create supplier",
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
            <DialogTitle>{isEdit ? "Edit supplier" : "Add supplier"}</DialogTitle>
            <DialogDescription>
              {isEdit ? `Update the details for ${supplier.supplierName}.` : "Enter the new supplier's details."}
            </DialogDescription>
          </DialogHeader>

          <FieldGroup>
            <div className="grid gap-4 sm:grid-cols-[1fr_2fr]">
              <Field data-invalid={!!errors.supplierCode || undefined}>
                <FieldLabel htmlFor="supplierCode">Code</FieldLabel>
                <Input
                  id="supplierCode"
                  placeholder="SUP-001"
                  aria-invalid={!!errors.supplierCode || undefined}
                  {...form.register("supplierCode")}
                />
                <FieldError errors={[errors.supplierCode]} />
              </Field>
              <Field data-invalid={!!errors.supplierName || undefined}>
                <FieldLabel htmlFor="supplierName">Name</FieldLabel>
                <Input
                  id="supplierName"
                  placeholder="Golden Rice Trading"
                  aria-invalid={!!errors.supplierName || undefined}
                  {...form.register("supplierName")}
                />
                <FieldError errors={[errors.supplierName]} />
              </Field>
            </div>

            <Field data-invalid={!!errors.contactPerson || undefined}>
              <FieldLabel htmlFor="contactPerson">Contact person</FieldLabel>
              <Input
                id="contactPerson"
                aria-invalid={!!errors.contactPerson || undefined}
                {...form.register("contactPerson")}
              />
              <FieldError errors={[errors.contactPerson]} />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={!!errors.phone || undefined}>
                <FieldLabel htmlFor="phone">Phone</FieldLabel>
                <Input
                  id="phone"
                  type="tel"
                  aria-invalid={!!errors.phone || undefined}
                  {...form.register("phone")}
                />
                <FieldError errors={[errors.phone]} />
              </Field>
              <Field data-invalid={!!errors.email || undefined}>
                <FieldLabel htmlFor="email">Email</FieldLabel>
                <Input
                  id="email"
                  type="email"
                  aria-invalid={!!errors.email || undefined}
                  {...form.register("email")}
                />
                <FieldError errors={[errors.email]} />
              </Field>
            </div>

            <Field data-invalid={!!errors.address || undefined}>
              <FieldLabel htmlFor="address">Address</FieldLabel>
              <Textarea
                id="address"
                rows={2}
                aria-invalid={!!errors.address || undefined}
                {...form.register("address")}
              />
              <FieldError errors={[errors.address]} />
            </Field>

            {isEdit && (
              <Controller
                control={form.control}
                name="isActive"
                render={({ field }) => (
                  <Field orientation="horizontal">
                    <FieldContent>
                      <FieldLabel htmlFor="isActive">Active</FieldLabel>
                      <FieldDescription>Inactive suppliers stay in the list but are marked inactive.</FieldDescription>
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
              {isEdit ? "Save changes" : "Create supplier"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
