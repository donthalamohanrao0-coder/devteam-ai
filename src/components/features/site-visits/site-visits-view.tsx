"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { VisitDialog, type VisitMode } from "./visit-dialog";
import { CancelVisitDialog, VisitActions, VisitList } from "./visit-list";
import { useSalespersonFilterOptions } from "@/components/features/shell/crm-context";
import { useLeadHref } from "@/components/features/shell/use-detail-links";
import { DescriptionList } from "@/components/shared/description-list";
import { calendarDays, MonthCalendar } from "@/components/shared/month-calendar";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/shared/states";
import { VisitStatusBadge } from "@/components/shared/status-badges";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Select } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useApi } from "@/hooks/use-api";
import { useUrlState } from "@/hooks/use-url-state";
import { withQuery } from "@/lib/api-client";
import { formatDateTime, formatTime, istDateKey } from "@/lib/format";
import type { PageMeta, SiteVisit } from "@/types";
import Link from "next/link";

const VIEWS = [
  { value: "calendar", label: "Calendar" },
  { value: "upcoming", label: "Upcoming" },
  { value: "completed", label: "Completed" },
  { value: "list", label: "All visits" },
];

export function SiteVisitsView() {
  const { params, update } = useUrlState();
  const people = useSalespersonFilterOptions();
  const [creating, setCreating] = useState(false);
  const view = params.get("view") ?? "calendar";
  const assignedToId = params.get("assignedToId") ?? "";

  return (
    <>
      <PageHeader
        title="Site Visits"
        actions={
          <>
            <Select
              aria-label="Salesperson"
              className="w-48"
              value={assignedToId}
              onChange={(event) => update({ assignedToId: event.target.value, page: null })}
              options={[{ value: "", label: "All salespeople" }, ...people]}
            />
            <Button onClick={() => setCreating(true)}>
              <Plus aria-hidden />
              Schedule visit
            </Button>
          </>
        }
      />
      <Tabs value={view} onValueChange={(next) => update({ view: next, page: null })}>
        <TabsList aria-label="Site visit views">
          {VIEWS.map((item) => (
            <TabsTrigger key={item.value} value={item.value}>
              {item.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value={view}>
          {view === "calendar" ? (
            <CalendarTab assignedToId={assignedToId} />
          ) : (
            <ListTab view={view} assignedToId={assignedToId} />
          )}
        </TabsContent>
      </Tabs>
      {creating ? (
        <VisitDialog mode={{ kind: "create" }} onClose={() => setCreating(false)} />
      ) : null}
    </>
  );
}

function ListTab({ view, assignedToId }: { view: string; assignedToId: string }) {
  const { params, update } = useUrlState();
  const page = Number(params.get("page")) || 1;
  const query = {
    upcoming: { status: "SCHEDULED", from: istDateKey(), order: "asc" },
    completed: { status: "COMPLETED", order: "desc" },
    list: { order: "desc" },
  }[view as "upcoming" | "completed" | "list"];
  const list = useApi<SiteVisit[]>(
    withQuery("/api/site-visits", { ...query, assignedToId, page, pageSize: 20 }),
  );
  const meta = list.meta as PageMeta | undefined;

  return (
    <Card className="overflow-hidden">
      {list.error ? (
        <ErrorState message={list.error.message} onRetry={list.reload} />
      ) : !list.data ? (
        <TableSkeleton />
      ) : list.data.length === 0 ? (
        <EmptyState title="No site visits here" />
      ) : (
        <VisitList visits={list.data} />
      )}
      {meta && meta.total > 0 ? (
        <Pagination {...meta} onPageChange={(next) => update({ page: next })} />
      ) : null}
    </Card>
  );
}

function CalendarTab({ assignedToId }: { assignedToId: string }) {
  const { params, update } = useUrlState();
  const month = params.get("month") ?? istDateKey().slice(0, 7);
  const days = calendarDays(month);
  const list = useApi<SiteVisit[]>(
    withQuery("/api/site-visits", {
      from: days[0],
      to: days[days.length - 1],
      assignedToId,
      order: "asc",
      pageSize: 100,
    }),
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mode, setMode] = useState<VisitMode | null>(null);
  const [cancelling, setCancelling] = useState<SiteVisit | null>(null);
  const leadHref = useLeadHref();
  const selected = list.data?.find((visit) => visit.id === selectedId);
  const total = Number(list.meta?.total ?? 0);

  if (list.error) return <ErrorState message={list.error.message} onRetry={list.reload} />;
  if (!list.data) return <TableSkeleton />;

  return (
    <>
      {total > list.data.length ? (
        <p className="mb-2 text-xs text-warning-text">
          Showing the first {list.data.length} of {total} visits. Use All visits to see the rest.
        </p>
      ) : null}
      <MonthCalendar
        month={month}
        onMonthChange={(next) => update({ month: next })}
        onSelectEvent={setSelectedId}
        events={list.data.map((visit) => ({
          id: visit.id,
          date: istDateKey(visit.startAt),
          time: formatTime(visit.startAt),
          title: `${visit.lead.fullName}, ${visit.property.name}`,
          status: visit.status,
        }))}
      />
      {selected && !mode && !cancelling ? (
        <Dialog
          open
          onOpenChange={() => setSelectedId(null)}
          title="Site visit"
          description={formatDateTime(selected.startAt)}
          footer={<VisitActions visit={selected} onMode={setMode} onCancel={setCancelling} />}
        >
          <DescriptionList
            items={[
              {
                label: "Customer",
                value: (
                  <Link
                    href={leadHref(selected.leadId)}
                    className="underline"
                    onClick={() => setSelectedId(null)}
                  >
                    {selected.lead.fullName}
                  </Link>
                ),
              },
              { label: "Status", value: <VisitStatusBadge status={selected.status} /> },
              { label: "Property", value: selected.property.name },
              { label: "Salesperson", value: selected.assignedTo.name },
              { label: "Duration", value: `${selected.durationMinutes} minutes` },
              { label: "Meeting details", value: selected.meetingDetails, wide: true },
              { label: "Feedback", value: selected.feedback, wide: true },
            ]}
          />
        </Dialog>
      ) : null}
      {mode ? (
        <VisitDialog
          mode={mode}
          onClose={() => {
            setMode(null);
            setSelectedId(null);
          }}
        />
      ) : null}
      <CancelVisitDialog
        visit={cancelling}
        onClose={() => {
          setCancelling(null);
          setSelectedId(null);
        }}
      />
    </>
  );
}
