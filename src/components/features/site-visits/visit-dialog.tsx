"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { LeadSelect } from "@/components/features/leads/lead-select";
import { useAssigneeOptions } from "@/components/features/shell/crm-context";
import { FormDialog } from "@/components/features/shell/form";
import { FormField } from "@/components/shared/form-field";
import { ErrorState, TableSkeleton } from "@/components/shared/states";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Dialog } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { useApi } from "@/hooks/use-api";
import { api } from "@/lib/api-client";
import { istInputToIso, toDateTimeInput } from "@/lib/format";
import type { Property, SiteVisit } from "@/types";

export type VisitMode =
  | { kind: "create"; leadId?: string; assignedToId?: string | null }
  | { kind: "edit" | "reschedule" | "complete"; visit: SiteVisit };

type Values = {
  leadId: string;
  propertyId: string;
  assignedToId: string;
  startAt: string;
  durationMinutes: number;
  meetingDetails: string;
  feedback: string;
};

const required = (message: string) => z.string().min(1, message);
const text = z.string().max(2000, "Must be at most 2000 characters");
const duration = z
  .number({ error: "Enter the duration in minutes" })
  .int("Enter whole minutes")
  .min(15, "At least 15 minutes")
  .max(480, "At most 8 hours");
const SCHEMAS = {
  create: z.object({
    leadId: required("Choose a customer"),
    propertyId: required("Choose a property"),
    assignedToId: required("Choose a salesperson"),
    startAt: required("Choose a date and time"),
    durationMinutes: duration,
    meetingDetails: text,
  }),
  edit: z.object({
    propertyId: required("Choose a property"),
    assignedToId: required("Choose a salesperson"),
    meetingDetails: text,
    feedback: text,
  }),
  reschedule: z.object({
    startAt: required("Choose a date and time"),
    durationMinutes: duration,
    meetingDetails: text,
  }),
  complete: z.object({ feedback: text }),
};

const TITLES = {
  create: ["Schedule site visit", "Schedule visit"],
  edit: ["Edit site visit", "Save changes"],
  reschedule: ["Reschedule site visit", "Reschedule"],
  complete: ["Complete site visit", "Mark completed"],
} as const;

type Props = { mode: VisitMode; onClose: () => void };

export function VisitDialog({ mode, onClose }: Props) {
  const properties = useApi<Property[]>("/api/properties?pageSize=100&sort=name&order=asc");
  if (!properties.data) {
    return (
      <Dialog open onOpenChange={onClose} title={TITLES[mode.kind][0]}>
        {properties.error ? (
          <ErrorState message={properties.error.message} onRetry={properties.reload} />
        ) : (
          <TableSkeleton rows={4} columns={2} />
        )}
      </Dialog>
    );
  }
  return <VisitForm mode={mode} onClose={onClose} properties={properties.data} />;
}

function VisitForm({ mode, onClose, properties }: Props & { properties: Property[] }) {
  const visit = mode.kind === "create" ? undefined : mode.visit;
  const assignees = useAssigneeOptions(visit?.assignedToId);
  const assignedToId = mode.kind === "create" ? (mode.assignedToId ?? "") : mode.visit.assignedToId;
  // Sold and inactive properties cannot be chosen for new visits (BR-15).
  const propertyOptions = properties.filter(
    (item) =>
      item.id === visit?.propertyId || item.status === "AVAILABLE" || item.status === "RESERVED",
  );
  const form = useForm<Values>({
    resolver: zodResolver(SCHEMAS[mode.kind] as z.ZodObject, undefined, { raw: true }) as never,
    defaultValues: {
      leadId: mode.kind === "create" ? (mode.leadId ?? "") : mode.visit.leadId,
      propertyId: visit?.propertyId ?? "",
      assignedToId: assignees.some((option) => option.value === assignedToId) ? assignedToId : "",
      startAt: visit ? toDateTimeInput(visit.startAt) : "",
      durationMinutes: visit?.durationMinutes ?? 60,
      meetingDetails: visit?.meetingDetails ?? "",
      feedback: visit?.feedback ?? "",
    },
  });
  const errors = form.formState.errors;
  const choose = mode.kind === "create" || mode.kind === "edit";
  const time = mode.kind === "create" || mode.kind === "reschedule";
  const feedback =
    mode.kind === "complete" || (mode.kind === "edit" && mode.visit.status === "COMPLETED");
  const [title, submitLabel] = TITLES[mode.kind];

  async function save(values: Values) {
    const { propertyId, meetingDetails, durationMinutes } = values;
    if (mode.kind === "create") {
      await api.post("/api/site-visits", {
        leadId: values.leadId,
        propertyId,
        assignedToId: values.assignedToId,
        startAt: istInputToIso(values.startAt),
        durationMinutes,
        meetingDetails,
      });
    } else {
      const url = `/api/site-visits/${mode.visit.id}`;
      if (mode.kind === "edit") {
        await api.patch(url, {
          action: "update",
          meetingDetails,
          ...(feedback ? { feedback: values.feedback } : {}),
          ...(propertyId !== mode.visit.propertyId ? { propertyId } : {}),
          ...(values.assignedToId !== mode.visit.assignedToId
            ? { assignedToId: values.assignedToId }
            : {}),
        });
      } else if (mode.kind === "reschedule") {
        await api.patch(url, {
          action: "reschedule",
          startAt: istInputToIso(values.startAt),
          durationMinutes,
          meetingDetails,
        });
      } else {
        await api.patch(url, { action: "complete", feedback: values.feedback });
      }
    }
    toast.success(mode.kind === "complete" ? "Site visit completed" : "Site visit saved");
    onClose();
  }

  return (
    <FormDialog
      title={title}
      description={
        visit
          ? `${visit.lead.fullName} at ${visit.property.name}`
          : "Times are in India time (IST)."
      }
      submitLabel={submitLabel}
      form={form}
      onSubmit={save}
      onClose={onClose}
    >
      {mode.kind === "create" && !mode.leadId ? (
        <LeadSelect
          error={errors.leadId?.message}
          onSelect={(lead) => {
            form.setValue("leadId", lead?.id ?? "");
            if (lead?.assignedTo?.isActive) form.setValue("assignedToId", lead.assignedTo.id);
          }}
        />
      ) : null}
      {choose ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="propertyId" label="Property" required error={errors.propertyId?.message}>
            {(control) => (
              <Select
                {...control}
                placeholder="Choose a property"
                options={propertyOptions.map((item) => ({
                  value: item.id,
                  label: `${item.name}, ${item.location}`,
                }))}
                {...form.register("propertyId")}
              />
            )}
          </FormField>
          <FormField
            id="assignedToId"
            label="Salesperson"
            required
            error={errors.assignedToId?.message}
          >
            {(control) => (
              <Select
                {...control}
                placeholder="Choose"
                options={assignees}
                {...form.register("assignedToId")}
              />
            )}
          </FormField>
        </div>
      ) : null}
      {time ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="startAt" label="Start (IST)" required error={errors.startAt?.message}>
            {(control) => (
              <Input {...control} type="datetime-local" {...form.register("startAt")} />
            )}
          </FormField>
          <FormField
            id="durationMinutes"
            label="Duration (minutes)"
            required
            error={errors.durationMinutes?.message}
          >
            {(control) => (
              <Input
                {...control}
                type="number"
                min={15}
                step={15}
                {...form.register("durationMinutes", { valueAsNumber: true })}
              />
            )}
          </FormField>
        </div>
      ) : null}
      {mode.kind === "complete" ? null : (
        <FormField
          id="meetingDetails"
          label="Meeting details"
          error={errors.meetingDetails?.message}
        >
          {(control) => <Textarea {...control} rows={3} {...form.register("meetingDetails")} />}
        </FormField>
      )}
      {feedback ? (
        <FormField id="feedback" label="Customer feedback" error={errors.feedback?.message}>
          {(control) => <Textarea {...control} rows={3} {...form.register("feedback")} />}
        </FormField>
      ) : null}
    </FormDialog>
  );
}
