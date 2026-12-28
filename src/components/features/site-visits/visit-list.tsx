"use client";

import Link from "next/link";
import { useState } from "react";
import { VisitDialog, type VisitMode } from "./visit-dialog";
import { useLeadHref } from "@/components/features/shell/use-detail-links";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { VisitStatusBadge } from "@/components/shared/status-badges";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { api } from "@/lib/api-client";
import { formatDateTime, formatTime } from "@/lib/format";
import type { SiteVisit } from "@/types";

export function VisitList({
  visits,
  showCustomer = true,
}: {
  visits: SiteVisit[];
  showCustomer?: boolean;
}) {
  const leadHref = useLeadHref();
  const [mode, setMode] = useState<VisitMode | null>(null);
  const [cancelling, setCancelling] = useState<SiteVisit | null>(null);

  return (
    <>
      <ul className="divide-y divide-border">
        {visits.map((visit) => (
          <li key={visit.id} className="flex flex-wrap items-start gap-x-4 gap-y-2 p-3">
            <div className="min-w-0 flex-1 basis-56">
              <p className="flex flex-wrap items-center gap-2 text-[13px] font-medium">
                {showCustomer ? (
                  <Link href={leadHref(visit.leadId)} scroll={false} className="hover:underline">
                    {visit.lead.fullName}
                  </Link>
                ) : null}
                <span className={showCustomer ? "font-normal text-muted-foreground" : ""}>
                  {visit.property.name}, {visit.property.location}
                </span>
                <VisitStatusBadge status={visit.status} />
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {formatDateTime(visit.startAt)} to {formatTime(visit.endAt)} ·{" "}
                {visit.assignedTo.name}
              </p>
              {visit.meetingDetails ? (
                <p className="mt-1 text-[13px] break-words">{visit.meetingDetails}</p>
              ) : null}
              {visit.feedback ? (
                <p className="mt-1 text-[13px] break-words">Feedback: {visit.feedback}</p>
              ) : null}
            </div>
            <VisitActions visit={visit} onMode={setMode} onCancel={setCancelling} />
          </li>
        ))}
      </ul>
      {mode ? <VisitDialog mode={mode} onClose={() => setMode(null)} /> : null}
      <CancelVisitDialog visit={cancelling} onClose={() => setCancelling(null)} />
    </>
  );
}

export function VisitActions({
  visit,
  onMode,
  onCancel,
}: {
  visit: SiteVisit;
  onMode: (mode: VisitMode) => void;
  onCancel: (visit: SiteVisit) => void;
}) {
  if (visit.status === "CANCELLED") return null;
  return (
    <div className="flex flex-wrap gap-1">
      {visit.status === "SCHEDULED" ? (
        <>
          <Button size="sm" onClick={() => onMode({ kind: "complete", visit })}>
            Complete
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => onMode({ kind: "reschedule", visit })}
          >
            Reschedule
          </Button>
        </>
      ) : null}
      <Button size="sm" variant="ghost" onClick={() => onMode({ kind: "edit", visit })}>
        Edit
      </Button>
      {visit.status === "SCHEDULED" ? (
        <Button size="sm" variant="ghost" onClick={() => onCancel(visit)}>
          Cancel
        </Button>
      ) : null}
    </div>
  );
}

export function CancelVisitDialog({
  visit,
  onClose,
}: {
  visit: SiteVisit | null;
  onClose: () => void;
}) {
  return (
    <ConfirmDialog
      open={visit !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Cancel this site visit?"
      description={visit ? `${visit.lead.fullName}, ${formatDateTime(visit.startAt)}` : undefined}
      confirmLabel="Cancel visit"
      cancelLabel="Keep it"
      destructive
      onConfirm={async () => {
        if (!visit) return;
        await api.patch(`/api/site-visits/${visit.id}`, { action: "cancel" });
        toast.success("Site visit cancelled");
      }}
    />
  );
}
