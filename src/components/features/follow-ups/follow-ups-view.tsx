"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { FollowUpDialog } from "./follow-up-dialog";
import { FollowUpList } from "./follow-up-list";
import { useSalespersonFilterOptions } from "@/components/features/shell/crm-context";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useApi } from "@/hooks/use-api";
import { useUrlState } from "@/hooks/use-url-state";
import { withQuery } from "@/lib/api-client";
import type { FollowUp, PageMeta } from "@/types";

const VIEWS = [
  { value: "today", label: "Today", empty: "Nothing due today" },
  { value: "upcoming", label: "Upcoming", empty: "No upcoming follow-ups" },
  { value: "overdue", label: "Overdue", empty: "Nothing is overdue" },
  { value: "completed", label: "Completed", empty: "No completed follow-ups" },
  { value: "all", label: "All", empty: "No follow-ups found" },
];

export function FollowUpsView() {
  const { params, update } = useUrlState();
  const people = useSalespersonFilterOptions();
  const [creating, setCreating] = useState(false);
  const view = params.get("view") ?? "today";
  const assignedToId = params.get("assignedToId") ?? "";
  const status = params.get("status") ?? "";
  const page = Number(params.get("page")) || 1;
  const list = useApi<FollowUp[]>(
    withQuery("/api/follow-ups", {
      view: view === "all" ? "" : view,
      status: view === "all" ? status : "",
      assignedToId,
      page,
      pageSize: 20,
    }),
  );
  const meta = list.meta as PageMeta | undefined;
  const empty = VIEWS.find((item) => item.value === view)?.empty ?? "No follow-ups found";

  return (
    <>
      <PageHeader
        title="Follow-ups"
        actions={
          <>
            <Select
              aria-label="Salesperson"
              className="w-48"
              value={assignedToId}
              onChange={(event) => update({ assignedToId: event.target.value, page: null })}
              options={[{ value: "", label: "All salespeople" }, ...people]}
            />
            {view === "all" ? (
              <Select
                aria-label="Status"
                className="w-40"
                value={status}
                onChange={(event) => update({ status: event.target.value, page: null })}
                options={[
                  { value: "", label: "Any status" },
                  { value: "PENDING", label: "Pending" },
                  { value: "COMPLETED", label: "Completed" },
                  { value: "CANCELLED", label: "Cancelled" },
                ]}
              />
            ) : null}
            <Button onClick={() => setCreating(true)}>
              <Plus aria-hidden />
              Schedule follow-up
            </Button>
          </>
        }
      />
      <Tabs value={view} onValueChange={(next) => update({ view: next, page: null, status: null })}>
        <TabsList aria-label="Follow-up views">
          {VIEWS.map((item) => (
            <TabsTrigger key={item.value} value={item.value}>
              {item.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value={view}>
          <Card className="overflow-hidden">
            {list.error ? (
              <ErrorState message={list.error.message} onRetry={list.reload} />
            ) : !list.data ? (
              <TableSkeleton />
            ) : list.data.length === 0 ? (
              <EmptyState title={empty} />
            ) : (
              <FollowUpList followUps={list.data} />
            )}
            {meta && meta.total > 0 ? (
              <Pagination {...meta} onPageChange={(next) => update({ page: next })} />
            ) : null}
          </Card>
        </TabsContent>
      </Tabs>
      {creating ? (
        <FollowUpDialog mode={{ kind: "create" }} onClose={() => setCreating(false)} />
      ) : null}
    </>
  );
}
