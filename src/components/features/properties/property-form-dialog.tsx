"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type FieldErrors, type Resolver } from "react-hook-form";
import { asNumber, FormDialog } from "@/components/features/shell/form";
import { FormField, FormSection } from "@/components/shared/form-field";
import { PROPERTY_STATUS_META } from "@/components/shared/status-badges";
import { Input, Select, Textarea } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { api } from "@/lib/api-client";
import { PROPERTY_TYPE_LABELS, toOptions } from "@/lib/format";
import { propertyCreateSchema } from "@/lib/validation";
import { PROPERTY_STATUSES, type Property, type PropertyStatus, type PropertyType } from "@/types";

type Values = {
  name: string;
  type: PropertyType;
  location: string;
  city: string;
  builder: string;
  price: number;
  areaSqft: number;
  bedrooms: number | null;
  bathrooms: number | null;
  status: PropertyStatus;
  description: string;
  /** Edited as comma-separated text and sent as a list. */
  amenities: string;
  imageRef: string;
};

const splitList = (value: unknown) =>
  String(value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

// The form edits amenities as text, so the server schema is applied to the split list.
const schemaResolver = zodResolver(propertyCreateSchema, undefined, { raw: true });

const resolver: Resolver<Values> = async (values, context, options) => {
  const result = await schemaResolver(
    { ...values, amenities: splitList(values.amenities) },
    context,
    options as never,
  );
  return Object.keys(result.errors).length
    ? { values: {}, errors: result.errors as FieldErrors<Values> }
    : { values, errors: {} };
};

export function PropertyFormDialog({
  property,
  onClose,
  onCreated,
}: {
  property?: Property;
  onClose: () => void;
  onCreated?: (id: string) => void;
}) {
  const form = useForm<Values>({
    resolver,
    defaultValues: {
      name: property?.name ?? "",
      type: property?.type ?? ("" as PropertyType),
      location: property?.location ?? "",
      city: property?.city ?? "Hyderabad",
      builder: property?.builder ?? "",
      price: property?.price ?? (null as unknown as number),
      areaSqft: property?.areaSqft ?? (null as unknown as number),
      bedrooms: property?.bedrooms ?? null,
      bathrooms: property?.bathrooms ?? null,
      status: property?.status ?? "AVAILABLE",
      description: property?.description ?? "",
      amenities: property?.amenities.join(", ") ?? "",
      imageRef: property?.imageRef ?? "",
    },
  });
  const { register } = form;
  const errors = form.formState.errors;

  async function save(values: Values) {
    const body = { ...values, amenities: splitList(values.amenities) };
    if (property) {
      await api.patch(`/api/properties/${property.id}`, body);
      toast.success("Property updated", values.name);
      onClose();
    } else {
      const created = await api.post<Property>("/api/properties", body);
      toast.success("Property added", `${created.name} (${created.code})`);
      if (onCreated) onCreated(created.id);
      else onClose();
    }
  }

  return (
    <FormDialog
      size="lg"
      title={property ? `Edit ${property.name}` : "Add property"}
      submitLabel={property ? "Save changes" : "Add property"}
      form={form}
      onSubmit={save}
      onClose={onClose}
    >
      <FormSection title="Property">
        <FormField id="name" label="Name" required error={errors.name?.message}>
          {(control) => <Input {...control} data-autofocus {...register("name")} />}
        </FormField>
        <FormField id="type" label="Type" required error={errors.type?.message}>
          {(control) => (
            <Select
              {...control}
              placeholder="Choose a type"
              options={toOptions(PROPERTY_TYPE_LABELS)}
              {...register("type")}
            />
          )}
        </FormField>
        <FormField id="builder" label="Builder" required error={errors.builder?.message}>
          {(control) => <Input {...control} {...register("builder")} />}
        </FormField>
        <FormField id="status" label="Availability" required error={errors.status?.message}>
          {(control) => (
            <Select
              {...control}
              options={PROPERTY_STATUSES.map((value) => ({
                value,
                label: PROPERTY_STATUS_META[value].label,
              }))}
              {...register("status")}
            />
          )}
        </FormField>
        <FormField id="location" label="Location" required error={errors.location?.message}>
          {(control) => <Input {...control} {...register("location")} />}
        </FormField>
        <FormField id="city" label="City" required error={errors.city?.message}>
          {(control) => <Input {...control} {...register("city")} />}
        </FormField>
      </FormSection>
      <FormSection title="Price and size">
        <FormField id="price" label="Price (₹)" required error={errors.price?.message}>
          {(control) => <Input {...control} type="number" {...register("price", asNumber)} />}
        </FormField>
        <FormField id="areaSqft" label="Area (sq ft)" required error={errors.areaSqft?.message}>
          {(control) => <Input {...control} type="number" {...register("areaSqft", asNumber)} />}
        </FormField>
        <FormField id="bedrooms" label="Bedrooms" error={errors.bedrooms?.message}>
          {(control) => <Input {...control} type="number" {...register("bedrooms", asNumber)} />}
        </FormField>
        <FormField id="bathrooms" label="Bathrooms" error={errors.bathrooms?.message}>
          {(control) => <Input {...control} type="number" {...register("bathrooms", asNumber)} />}
        </FormField>
      </FormSection>
      <FormField id="description" label="Description" error={errors.description?.message}>
        {(control) => <Textarea {...control} rows={3} {...register("description")} />}
      </FormField>
      <FormField
        id="amenities"
        label="Amenities"
        hint="Separate with commas"
        error={errors.amenities?.message}
      >
        {(control) => <Input {...control} {...register("amenities")} />}
      </FormField>
      <FormField
        id="imageRef"
        label="Image path"
        hint="A file inside public/, for example /images/properties/villa.svg"
        error={errors.imageRef?.message}
      >
        {(control) => <Input {...control} {...register("imageRef")} />}
      </FormField>
    </FormDialog>
  );
}
