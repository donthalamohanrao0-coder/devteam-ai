"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { LeadSelect } from "@/components/features/leads/lead-select";
import { useAssigneeOptions } from "@/components/features/shell/crm-context";
import { FormDialog } from "@/components/features/shell/form";
import { FormField } from "@/components/shared/form-field";
import { Input, Select, Textarea } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { api } from "@/lib/api-client";
import { FOLLOW_UP_TYPE_LABELS, istInputToIso, toDateTimeInput, toOptions } from "@/lib/format";
import { FOLLOW_UP_TYPES, type FollowUp } from "@/types";

export type FollowUpMode =
  | { kind: "create"; leadId?: string; assignedToId?: string | null }
  | { kind: "edit" | "reschedule" | "complete"; followUp: FollowUp };

type Values = {
  leadId: string;
  assignedToId: string;
  type: string;
  dueAt: string;
  notes: string;
};

const required = (message: string) => z.string().min(1, message);
const base = z.object({ notes: z.string().max(2000, "Must be at most 2000 characters") });
const SCHEMAS = {
  create: base.extend({
    leadId: required("Choose a customer"),
    assignedToId: required("Choose a salesperson"),
    type: z.enum(FOLLOW_UP_TYPES, { error: "Choose a category" }),
    dueAt: required("Choose a date and time"),
  }),
  edit: base.extend({ assignedToId: required("Choose a salesperson") }),
  reschedule: base.extend({ dueAt: required("Choose a date and time") }),
  complete: base,
};

const TITLES = {
  create: ["Schedule follow-up", "Schedule"],
  edit: ["Edit follow-up", "Save changes"],
  reschedule: ["Reschedule follow-up", "Reschedule"],
  complete: ["Complete follow-up", "Mark completed"],
} as const;

export function FollowUpDialog({ mode, onClose }: { mode: FollowUpMode; onClose: () => void }) {
  const existing = mode.kind === "create" ? undefined : mode.followUp;
  const assignedToId =
    mode.kind === "create" ? (mode.assignedToId ?? "") : mode.followUp.assignedToId;
  const assignees = useAssigneeOptions(existing?.assignedToId);
  const form = useForm<Values>({
    resolver: zodResolver(SCHEMAS[mode.kind], undefined, { raw: true }) as never,
    defaultValues: {
      leadId: mode.kind === "create" ? (mode.leadId ?? "") : mode.followUp.leadId,
      assignedToId: assignees.some((option) => option.value === assignedToId) ? assignedToId : "",
      type: existing?.type ?? "PHONE_CALL",
      dueAt: existing ? toDateTimeInput(existing.dueAt) : "",
      notes: existing?.notes ?? "",
    },
  });
  const errors = form.formState.errors;
  const showPeople = mode.kind === "create" || mode.kind === "edit";
  const showDue = mode.kind === "create" || mode.kind === "reschedule";
  const [title, submitLabel] = TITLES[mode.kind];

  async function save(values: Values) {
    const { notes, type, dueAt, leadId } = values;
    if (mode.kind === "create") {
      await api.post("/api/follow-ups", {
        leadId,
        assignedToId: values.assignedToId,
        type,
        dueAt: istInputToIso(dueAt),
        notes,
      });
    } else {
      const url = `/api/follow-ups/${mode.followUp.id}`;
      if (mode.kind === "edit") {
        await api.patch(url, {
          action: "update",
          type,
          notes,
          ...(values.assignedToId !== mode.followUp.assignedToId
            ? { assignedToId: values.assignedToId }
            : {}),
        });
      } else if (mode.kind === "reschedule") {
        await api.patch(url, { action: "reschedule", dueAt: istInputToIso(dueAt), notes });
      } else {
        await api.patch(url, { action: "complete", notes });
      }
    }
    toast.success(mode.kind === "complete" ? "Follow-up completed" : "Follow-up saved");
    onClose();
  }

  return (
    <FormDialog
      title={title}
      description={existing ? existing.lead.fullName : "Times are in India time (IST)."}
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
      {showPeople ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="type" label="Category" required error={errors.type?.message}>
            {(control) => (
              <Select
                {...control}
                options={toOptions(FOLLOW_UP_TYPE_LABELS)}
                {...form.register("type")}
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
      {showDue ? (
        <FormField id="dueAt" label="Due (IST)" required error={errors.dueAt?.message}>
          {(control) => <Input {...control} type="datetime-local" {...form.register("dueAt")} />}
        </FormField>
      ) : null}
      <FormField id="notes" label="Notes" error={errors.notes?.message}>
        {(control) => <Textarea {...control} rows={3} {...form.register("notes")} />}
      </FormField>
    </FormDialog>
  );
}
