"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LeadFormDialog } from "./lead-form-dialog";
import { FollowUpDialog } from "@/components/features/follow-ups/follow-up-dialog";
import { FollowUpList } from "@/components/features/follow-ups/follow-up-list";
import { useStageChange } from "@/components/features/pipeline/use-stage-change";
import { useMoney } from "@/components/features/shell/crm-context";
import { errorText } from "@/components/features/shell/form";
import { useLeadHref, usePropertyHref } from "@/components/features/shell/use-detail-links";
import { VisitDialog } from "@/components/features/site-visits/visit-dialog";
import { VisitList } from "@/components/features/site-visits/visit-list";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DescriptionList } from "@/components/shared/description-list";
import { FormField } from "@/components/shared/form-field";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/shared/states";
import { STAGE_META, StageBadge } from "@/components/shared/status-badges";
import { Timeline, TimelineItem } from "@/components/shared/timeline";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/dialog";
import { Select, Textarea } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toast";
import { useApi } from "@/hooks/use-api";
import { useUrlState } from "@/hooks/use-url-state";
import { api } from "@/lib/api-client";
import {
  formatDate,
  formatDateTime,
  PROPERTY_TYPE_LABELS,
  TIMELINE_LABELS,
  formatPhone,
} from "@/lib/format";
import { noteCreateSchema } from "@/lib/validation";
import {
  LEAD_STAGES,
  type Activity,
  type LeadDetail,
  type LeadStage,
  type Note,
  type Property,
} from "@/types";

export function LeadDrawer() {
  const { params } = useUrlState();
  const router = useRouter();
  const leadHref = useLeadHref();
  const id = params.get("lead");
  if (!id) return null;
  return (
    <LeadPanel key={id} id={id} onClose={() => router.replace(leadHref(null), { scroll: false })} />
  );
}

function LeadPanel({ id, onClose }: { id: string; onClose: () => void }) {
  const { data: lead, error, reload } = useApi<LeadDetail>(`/api/leads/${id}`);
  const [dialog, setDialog] = useState<"edit" | "archive" | "follow-up" | "visit" | null>(null);
  const stage = useStageChange();
  const router = useRouter();
  const leadHref = useLeadHref();
  const close = () => setDialog(null);
  const archived = Boolean(lead?.archivedAt);

  async function restore() {
    try {
      await api.post(`/api/leads/${id}/restore`);
      toast.success("Lead restored");
    } catch (cause) {
      toast.error("Could not restore the lead", errorText(cause));
    }
  }

  return (
    <Drawer
      size="lg"
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={lead?.fullName ?? "Customer"}
      description={lead ? `${lead.code} · ${formatPhone(lead.phone)}` : undefined}
    >
      {error && !lead ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : !lead ? (
        <TableSkeleton columns={3} />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <StageBadge stage={lead.stage} />
            {archived ? <span className="text-xs text-muted-foreground">Archived</span> : null}
            <span className="mr-auto" />
            {archived ? (
              <Button size="sm" onClick={restore}>
                Restore
              </Button>
            ) : (
              <>
                <Select
                  aria-label="Move to stage"
                  className="w-48"
                  value={lead.stage}
                  disabled={stage.pendingId === lead.id}
                  options={LEAD_STAGES.map((value) => ({ value, label: STAGE_META[value].label }))}
                  onChange={(event) => stage.move(lead, event.target.value as LeadStage)}
                />
                <Button size="sm" variant="secondary" onClick={() => setDialog("edit")}>
                  Edit
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setDialog("archive")}>
                  Archive
                </Button>
              </>
            )}
          </div>

          <Tabs defaultValue="overview" className="mt-4">
            <TabsList>
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="timeline">Timeline</TabsTrigger>
              <TabsTrigger value="properties">Properties ({lead.properties.length})</TabsTrigger>
              <TabsTrigger value="follow-ups">Follow-ups ({lead.followUps.length})</TabsTrigger>
              <TabsTrigger value="visits">Visits ({lead.siteVisits.length})</TabsTrigger>
            </TabsList>
            <TabsContent value="overview">
              <Overview lead={lead} />
            </TabsContent>
            <TabsContent value="timeline">
              <TimelineTab leadId={lead.id} notes={lead.notes} />
            </TabsContent>
            <TabsContent value="properties">
              <PropertiesTab lead={lead} />
            </TabsContent>
            <TabsContent value="follow-ups">
              {archived ? null : (
                <Button size="sm" onClick={() => setDialog("follow-up")}>
                  Schedule follow-up
                </Button>
              )}
              {lead.followUps.length ? (
                <FollowUpList followUps={lead.followUps} showCustomer={false} />
              ) : (
                <EmptyState title="No follow-ups yet" />
              )}
            </TabsContent>
            <TabsContent value="visits">
              {archived ? null : (
                <Button size="sm" onClick={() => setDialog("visit")}>
                  Schedule site visit
                </Button>
              )}
              {lead.siteVisits.length ? (
                <VisitList visits={lead.siteVisits} showCustomer={false} />
              ) : (
                <EmptyState title="No site visits yet" />
              )}
            </TabsContent>
          </Tabs>

          {stage.dialog}
          {dialog === "edit" ? (
            <LeadFormDialog
              lead={lead}
              onClose={close}
              onOpenLead={(other) => router.replace(leadHref(other), { scroll: false })}
            />
          ) : null}
          {dialog === "follow-up" ? (
            <FollowUpDialog
              mode={{ kind: "create", leadId: lead.id, assignedToId: lead.assignedToId }}
              onClose={close}
            />
          ) : null}
          {dialog === "visit" ? (
            <VisitDialog
              mode={{ kind: "create", leadId: lead.id, assignedToId: lead.assignedToId }}
              onClose={close}
            />
          ) : null}
          <ConfirmDialog
            open={dialog === "archive"}
            onOpenChange={(open) => {
              if (!open) close();
            }}
            title={`Archive ${lead.fullName}?`}
            description="The lead is hidden from active lists. You can restore it at any time."
            confirmLabel="Archive lead"
            destructive
            onConfirm={async () => {
              await api.post(`/api/leads/${lead.id}/archive`);
              toast.success("Lead archived", lead.fullName);
            }}
          />
        </>
      )}
    </Drawer>
  );
}

function Overview({ lead }: { lead: LeadDetail }) {
  const { money, budget } = useMoney();
  return (
    <DescriptionList
      items={[
        { label: "Phone", value: formatPhone(lead.phone) },
        { label: "Email", value: lead.email },
        { label: "City", value: lead.city },
        { label: "Preferred location", value: lead.preferredLocation },
        { label: "Budget", value: budget(lead.minBudget, lead.maxBudget) },
        { label: "Property type", value: PROPERTY_TYPE_LABELS[lead.propertyType] },
        { label: "Purchase timeline", value: TIMELINE_LABELS[lead.purchaseTimeline] },
        { label: "Lead source", value: lead.source.name },
        { label: "Salesperson", value: lead.assignedTo?.name ?? "Unassigned" },
        ...(lead.stage === "CLOSED_WON"
          ? [
              { label: "Closed deal value", value: money(lead.closedDealValue) },
              { label: "Closing date", value: formatDate(lead.closingDate) },
            ]
          : []),
        ...(lead.stage === "CLOSED_LOST" ? [{ label: "Lost reason", value: lead.lostReason }] : []),
        { label: "Created", value: formatDateTime(lead.createdAt) },
        { label: "Updated", value: formatDateTime(lead.updatedAt) },
        { label: "Requirements", value: lead.requirements, wide: true },
      ]}
    />
  );
}

function TimelineTab({ leadId, notes }: { leadId: string; notes: Note[] }) {
  // Activity rows reference notes by id; the text comes from the lead record.
  const noteText = new Map(notes.map((item) => [item.id, item.body]));
  const [pageSize, setPageSize] = useState(20);
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const activities = useApi<Activity[]>(`/api/leads/${leadId}/activities?pageSize=${pageSize}`);
  const total = Number(activities.meta?.total ?? 0);

  async function addNote() {
    const parsed = noteCreateSchema.safeParse({ body: note });
    if (!parsed.success) {
      setNoteError(parsed.error.issues[0]?.message);
      return;
    }
    setNoteError(undefined);
    setSaving(true);
    try {
      await api.post(`/api/leads/${leadId}/notes`, { body: note });
      setNote("");
      toast.success("Note added");
    } catch (error) {
      setNoteError(errorText(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <form
        className="space-y-2"
        onSubmit={(event) => {
          event.preventDefault();
          void addNote();
        }}
      >
        <FormField label="Add a note" error={noteError}>
          {(control) => (
            <Textarea
              {...control}
              rows={2}
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          )}
        </FormField>
        <Button type="submit" size="sm" loading={saving}>
          Save note
        </Button>
      </form>
      {activities.error && !activities.data ? (
        <ErrorState message={activities.error.message} onRetry={activities.reload} />
      ) : !activities.data ? (
        <TableSkeleton rows={4} columns={2} />
      ) : activities.data.length === 0 ? (
        <EmptyState title="No history yet" />
      ) : (
        <Timeline>
          {activities.data.map((item) => (
            <TimelineItem
              key={item.id}
              type={item.type}
              title={item.summary}
              description={noteText.get(String(item.metadata?.noteId)) ?? item.actor?.name}
              timestamp={formatDateTime(item.occurredAt)}
              dateTime={item.occurredAt}
            />
          ))}
        </Timeline>
      )}
      {total > pageSize && pageSize < 100 ? (
        <Button variant="secondary" size="sm" onClick={() => setPageSize(100)}>
          Show older entries
        </Button>
      ) : null}
    </div>
  );
}

function PropertiesTab({ lead }: { lead: LeadDetail }) {
  const { money } = useMoney();
  const propertyHref = usePropertyHref();
  const all = useApi<Property[]>("/api/properties?pageSize=100&sort=name&order=asc");
  const [selected, setSelected] = useState("");
  const [busy, setBusy] = useState(false);
  const linked = new Set(lead.properties.map((item) => item.id));
  const archived = Boolean(lead.archivedAt);

  async function change(action: () => Promise<unknown>, done: string) {
    setBusy(true);
    try {
      await action();
      toast.success(done);
      setSelected("");
    } catch (error) {
      toast.error("Could not update the property link", errorText(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      {archived ? null : (
        <div className="flex gap-2">
          <Select
            aria-label="Property to link"
            placeholder="Choose a property to link"
            value={selected}
            onChange={(event) => setSelected(event.target.value)}
            options={(all.data ?? [])
              .filter((item) => !linked.has(item.id))
              .map((item) => ({ value: item.id, label: `${item.name}, ${item.location}` }))}
          />
          <Button
            disabled={!selected}
            loading={busy}
            onClick={() =>
              change(
                () => api.post(`/api/leads/${lead.id}/properties`, { propertyId: selected }),
                "Property linked",
              )
            }
          >
            Link
          </Button>
        </div>
      )}
      {lead.properties.length === 0 ? (
        <EmptyState title="No properties shortlisted" />
      ) : (
        <ul className="divide-y divide-border">
          {lead.properties.map((item) => (
            <li key={item.id} className="flex items-center gap-3 py-2">
              <div className="min-w-0 flex-1">
                <Link
                  href={propertyHref(item.id)}
                  scroll={false}
                  className="text-[13px] font-medium hover:underline"
                >
                  {item.name}
                </Link>
                <p className="text-xs text-muted-foreground">
                  {item.location} · {money(item.price)}
                </p>
              </div>
              <Button
                size="sm"
                variant="ghost"
                disabled={busy}
                aria-label={`Unlink ${item.name}`}
                onClick={() =>
                  change(
                    () => api.delete(`/api/leads/${lead.id}/properties/${item.id}`),
                    "Property unlinked",
                  )
                }
              >
                Unlink
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
