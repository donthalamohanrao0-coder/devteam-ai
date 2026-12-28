"use client";

import Link from "next/link";
import { useState } from "react";
import { FollowUpDialog, type FollowUpMode } from "./follow-up-dialog";
import { useLeadHref } from "@/components/features/shell/use-detail-links";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { FollowUpStatusBadge } from "@/components/shared/status-badges";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { api } from "@/lib/api-client";
import { FOLLOW_UP_TYPE_LABELS, formatDateTime } from "@/lib/format";
import type { FollowUp } from "@/types";

export function FollowUpList({
  followUps,
  showCustomer = true,
}: {
  followUps: FollowUp[];
  showCustomer?: boolean;
}) {
  const leadHref = useLeadHref();
  const [mode, setMode] = useState<FollowUpMode | null>(null);
  const [cancelling, setCancelling] = useState<FollowUp | null>(null);

  return (
    <>
      <ul className="divide-y divide-border">
        {followUps.map((item) => (
          <li key={item.id} className="flex flex-wrap items-start gap-x-4 gap-y-2 p-3">
            <div className="min-w-0 flex-1 basis-56">
              <p className="flex flex-wrap items-center gap-2 text-[13px] font-medium">
                {showCustomer ? (
                  <Link href={leadHref(item.leadId)} scroll={false} className="hover:underline">
                    {item.lead.fullName}
                  </Link>
                ) : null}
                <span className={showCustomer ? "font-normal text-muted-foreground" : ""}>
                  {FOLLOW_UP_TYPE_LABELS[item.type]}
                </span>
                <FollowUpStatusBadge status={item.isOverdue ? "OVERDUE" : item.status} />
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Due {formatDateTime(item.dueAt)} · {item.assignedTo.name}
                {item.completedAt ? ` · Completed ${formatDateTime(item.completedAt)}` : ""}
              </p>
              {item.notes ? (
                <p className="mt-1 text-[13px] break-words whitespace-pre-line">{item.notes}</p>
              ) : null}
            </div>
            {item.status === "PENDING" ? (
              <div className="flex flex-wrap gap-1">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setMode({ kind: "complete", followUp: item })}
                >
                  Complete
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setMode({ kind: "reschedule", followUp: item })}
                >
                  Reschedule
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setMode({ kind: "edit", followUp: item })}
                >
                  Edit
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setCancelling(item)}>
                  Cancel
                </Button>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
      {mode ? <FollowUpDialog mode={mode} onClose={() => setMode(null)} /> : null}
      <ConfirmDialog
        open={cancelling !== null}
        onOpenChange={(open) => {
          if (!open) setCancelling(null);
        }}
        title="Cancel this follow-up?"
        description={
          cancelling
            ? `${cancelling.lead.fullName}, due ${formatDateTime(cancelling.dueAt)}`
            : undefined
        }
        confirmLabel="Cancel follow-up"
        cancelLabel="Keep it"
        destructive
        onConfirm={async () => {
          if (!cancelling) return;
          await api.patch(`/api/follow-ups/${cancelling.id}`, { action: "cancel" });
          toast.success("Follow-up cancelled");
        }}
      />
    </>
  );
}
