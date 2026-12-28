"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { asNumber, errorText, FormDialog } from "@/components/features/shell/form";
import { FormField } from "@/components/shared/form-field";
import { STAGE_META } from "@/components/shared/status-badges";
import { Input, Textarea } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { api } from "@/lib/api-client";
import { istDateKey } from "@/lib/format";
import { stageChangeSchema, type StageChangeInput } from "@/lib/validation";
import type { LeadStage } from "@/types";

type Target = { id: string; fullName: string; stage: LeadStage };
type Closing = { lead: Target; stage: "CLOSED_WON" | "CLOSED_LOST" };

/**
 * Change a lead's stage. Closing asks for the required details first (BR-08, BR-09).
 * Render `dialog` once in the calling component.
 */
export function useStageChange() {
  const [closing, setClosing] = useState<Closing | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  async function move(lead: Target, stage: LeadStage) {
    if (stage === lead.stage) return;
    if (stage === "CLOSED_WON" || stage === "CLOSED_LOST") {
      setClosing({ lead, stage });
      return;
    }
    setPendingId(lead.id);
    try {
      await api.patch(`/api/leads/${lead.id}/stage`, { stage });
      toast.success(`${lead.fullName} moved to ${STAGE_META[stage].label}`);
    } catch (error) {
      toast.error("Could not change the stage", errorText(error));
    } finally {
      setPendingId(null);
    }
  }

  const dialog = closing ? <ClosingDialog {...closing} onClose={() => setClosing(null)} /> : null;

  return { move, dialog, pendingId };
}

function ClosingDialog({ lead, stage, onClose }: Closing & { onClose: () => void }) {
  const won = stage === "CLOSED_WON";
  const form = useForm<StageChangeInput>({
    resolver: zodResolver(stageChangeSchema, undefined, { raw: true }),
    defaultValues: won
      ? { stage, closedDealValue: null, closingDate: istDateKey() }
      : { stage, lostReason: "" },
  });
  const errors = form.formState.errors;

  return (
    <FormDialog
      size="sm"
      title={won ? "Mark as Closed Won" : "Mark as Closed Lost"}
      description={lead.fullName}
      submitLabel={won ? "Close deal" : "Mark as lost"}
      form={form}
      onClose={onClose}
      onSubmit={async (values) => {
        await api.patch(`/api/leads/${lead.id}/stage`, values);
        toast.success(`${lead.fullName} marked ${STAGE_META[stage].label}`);
        onClose();
      }}
    >
      {won ? (
        <>
          <FormField
            id="closedDealValue"
            label="Deal value (₹)"
            required
            hint="Sale price of the property in whole rupees"
            error={errors.closedDealValue?.message}
          >
            {(control) => (
              <Input
                {...control}
                data-autofocus
                type="number"
                min={1}
                {...form.register("closedDealValue", asNumber)}
              />
            )}
          </FormField>
          <FormField
            id="closingDate"
            label="Closing date"
            required
            error={errors.closingDate?.message}
          >
            {(control) => (
              <Input
                {...control}
                type="date"
                max={istDateKey()}
                {...form.register("closingDate")}
              />
            )}
          </FormField>
        </>
      ) : (
        <FormField id="lostReason" label="Reason" required error={errors.lostReason?.message}>
          {(control) => <Textarea {...control} data-autofocus {...form.register("lostReason")} />}
        </FormField>
      )}
    </FormDialog>
  );
}
