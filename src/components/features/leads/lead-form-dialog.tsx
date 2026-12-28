"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { asId, asNumber, errorText, FormDialog } from "@/components/features/shell/form";
import { useAssigneeOptions, useCrm } from "@/components/features/shell/crm-context";
import { FormField, FormSection } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { api, ApiError } from "@/lib/api-client";
import { PROPERTY_TYPE_LABELS, TIMELINE_LABELS, toOptions } from "@/lib/format";
import { leadCreateSchema, leadUpdateSchema, type LeadCreateInput } from "@/lib/validation";
import type { Lead } from "@/types";

type Duplicate = { id: string; name?: string; archived: boolean };

export function LeadFormDialog({
  lead,
  onClose,
  onOpenLead,
}: {
  /** Omit to create a new lead. */
  lead?: Lead;
  onClose: () => void;
  onOpenLead: (id: string) => void;
}) {
  const { sources } = useCrm();
  const assignees = useAssigneeOptions(lead?.assignedToId);
  const [duplicate, setDuplicate] = useState<Duplicate>();
  const form = useForm<LeadCreateInput>({
    resolver: zodResolver(lead ? leadUpdateSchema : leadCreateSchema, undefined, {
      raw: true,
    }) as never,
    defaultValues: {
      fullName: lead?.fullName ?? "",
      phone: lead?.phone ?? "",
      email: lead?.email ?? "",
      city: lead?.city ?? "Hyderabad",
      preferredLocation: lead?.preferredLocation ?? "",
      minBudget: lead?.minBudget ?? null,
      maxBudget: lead?.maxBudget ?? null,
      propertyType: lead?.propertyType ?? ("" as LeadCreateInput["propertyType"]),
      purchaseTimeline: lead?.purchaseTimeline ?? "UNKNOWN",
      sourceId: lead?.sourceId ?? "",
      assignedToId: lead?.assignedToId ?? null,
      requirements: lead?.requirements ?? "",
      ...(lead ? {} : { notes: "" }),
    },
  });
  const { register, formState } = form;
  const errors = formState.errors;

  async function save(values: LeadCreateInput) {
    setDuplicate(undefined);
    try {
      if (lead) {
        // Send only what changed, so untouched values are never re-validated as new input.
        const dirty = formState.dirtyFields as Record<string, unknown>;
        const changes = Object.fromEntries(Object.entries(values).filter(([key]) => dirty[key]));
        if (Object.keys(changes).length) await api.patch(`/api/leads/${lead.id}`, changes);
        toast.success("Lead updated", values.fullName);
      } else {
        const created = await api.post<Lead>("/api/leads", values);
        toast.success("Lead added", `${created.fullName} (${created.code})`);
        // Opening the new lead also dismisses this dialog.
        onOpenLead(created.id);
        return;
      }
      onClose();
    } catch (error) {
      if (error instanceof ApiError && error.code === "DUPLICATE_PHONE") {
        const { existingLeadId, existingLeadName, archived } = error.meta as {
          existingLeadId?: string;
          existingLeadName?: string;
          archived?: boolean;
        };
        if (existingLeadId) {
          setDuplicate({ id: existingLeadId, name: existingLeadName, archived: Boolean(archived) });
        }
      }
      throw error;
    }
  }

  async function restore(id: string) {
    try {
      await api.post(`/api/leads/${id}/restore`);
      toast.success("Lead restored");
      onOpenLead(id);
    } catch (error) {
      toast.error("Could not restore the lead", errorText(error));
    }
  }

  return (
    <FormDialog
      size="lg"
      title={lead ? `Edit ${lead.fullName}` : "Add lead"}
      submitLabel={lead ? "Save changes" : "Add lead"}
      form={form}
      onSubmit={save}
      onClose={onClose}
      notice={
        duplicate ? (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-warning-soft px-3 py-2 text-[13px] text-warning-text">
            <span className="mr-auto">
              {duplicate.name ?? "Another lead"} already uses this phone number
              {duplicate.archived ? " and is archived." : "."}
            </span>
            <Button variant="secondary" size="sm" onClick={() => onOpenLead(duplicate.id)}>
              Open existing lead
            </Button>
            {duplicate.archived ? (
              <Button size="sm" onClick={() => restore(duplicate.id)}>
                Restore it
              </Button>
            ) : null}
          </div>
        ) : null
      }
    >
      <FormSection title="Customer">
        <FormField id="fullName" label="Full name" required error={errors.fullName?.message}>
          {(control) => <Input {...control} data-autofocus {...register("fullName")} />}
        </FormField>
        <FormField
          id="phone"
          label="Phone"
          required
          error={errors.phone?.message}
          hint="10-digit Indian mobile number"
        >
          {(control) => <Input {...control} inputMode="tel" {...register("phone")} />}
        </FormField>
        <FormField id="email" label="Email" error={errors.email?.message}>
          {(control) => <Input {...control} type="email" {...register("email")} />}
        </FormField>
        <FormField id="city" label="City" required error={errors.city?.message}>
          {(control) => <Input {...control} {...register("city")} />}
        </FormField>
      </FormSection>
      <FormSection title="Requirement">
        <FormField
          id="propertyType"
          label="Preferred property type"
          required
          error={errors.propertyType?.message}
        >
          {(control) => (
            <Select
              {...control}
              placeholder="Choose a type"
              options={toOptions(PROPERTY_TYPE_LABELS)}
              {...register("propertyType")}
            />
          )}
        </FormField>
        <FormField
          id="preferredLocation"
          label="Preferred location"
          error={errors.preferredLocation?.message}
        >
          {(control) => <Input {...control} {...register("preferredLocation")} />}
        </FormField>
        <FormField
          id="minBudget"
          label="Minimum budget (₹)"
          error={errors.minBudget?.message}
          hint="Whole rupees, for example 8000000 for ₹80 lakh"
        >
          {(control) => (
            <Input {...control} type="number" min={0} {...register("minBudget", asNumber)} />
          )}
        </FormField>
        <FormField id="maxBudget" label="Maximum budget (₹)" error={errors.maxBudget?.message}>
          {(control) => (
            <Input {...control} type="number" min={0} {...register("maxBudget", asNumber)} />
          )}
        </FormField>
        <FormField
          id="purchaseTimeline"
          label="Purchase timeline"
          error={errors.purchaseTimeline?.message}
        >
          {(control) => (
            <Select
              {...control}
              options={toOptions(TIMELINE_LABELS)}
              {...register("purchaseTimeline")}
            />
          )}
        </FormField>
      </FormSection>
      <FormSection title="Assignment">
        <FormField id="sourceId" label="Lead source" required error={errors.sourceId?.message}>
          {(control) => (
            <Select
              {...control}
              placeholder="Choose a source"
              options={sources
                .filter((source) => source.isActive || source.id === lead?.sourceId)
                .map((source) => ({ value: source.id, label: source.name }))}
              {...register("sourceId")}
            />
          )}
        </FormField>
        <FormField id="assignedToId" label="Salesperson" error={errors.assignedToId?.message}>
          {(control) => (
            <Select
              {...control}
              placeholder="Unassigned"
              options={assignees}
              {...register("assignedToId", asId)}
            />
          )}
        </FormField>
      </FormSection>
      <FormField id="requirements" label="Requirements" error={errors.requirements?.message}>
        {(control) => <Textarea {...control} rows={2} {...register("requirements")} />}
      </FormField>
      {lead ? null : (
        <FormField id="notes" label="First note" error={errors.notes?.message}>
          {(control) => <Textarea {...control} rows={2} {...register("notes")} />}
        </FormField>
      )}
    </FormDialog>
  );
}
