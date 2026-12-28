"use client";

import type { ColumnDef, SortingState } from "@tanstack/react-table";
import { Download } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LeadFormDialog } from "./lead-form-dialog";
import {
  useCrm,
  useMoney,
  useSalespersonFilterOptions,
} from "@/components/features/shell/crm-context";
import { useLeadHref } from "@/components/features/shell/use-detail-links";
import { DataTable } from "@/components/shared/data-table";
import {
  ClearFiltersButton,
  FilterBar,
  MultiSelectFilter,
  SearchInput,
} from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/states";
import { STAGE_META, StageBadge } from "@/components/shared/status-badges";
import { Button, buttonVariants } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { useApi } from "@/hooks/use-api";
import { useUrlState } from "@/hooks/use-url-state";
import { withQuery } from "@/lib/api-client";
import { formatDate, PROPERTY_TYPE_LABELS, toOptions, formatPhone } from "@/lib/format";
import { LEAD_STAGES, type Lead, type PageMeta } from "@/types";

const FILTER_KEYS = ["q", "stage", "sourceId", "assignedToId", "propertyType", "city", "archived"];

export function LeadsView() {
  const { params, update } = useUrlState();
  const { settings, sources } = useCrm();
  const { budget } = useMoney();
  const people = useSalespersonFilterOptions();
  const router = useRouter();
  const leadHref = useLeadHref();

  const filters = {
    q: params.get("q") ?? "",
    stage: params.getAll("stage"),
    sourceId: params.getAll("sourceId"),
    assignedToId: params.getAll("assignedToId"),
    propertyType: params.getAll("propertyType"),
    city: params.get("city") ?? "",
    archived: params.get("archived") ?? "",
  };
  const sort = params.get("sort") ?? "createdAt";
  const order = params.get("order") ?? "desc";
  const page = Number(params.get("page")) || 1;
  const pageSize = Number(params.get("pageSize")) || settings.pageSize;
  const list = useApi<Lead[]>(withQuery("/api/leads", { ...filters, sort, order, page, pageSize }));
  const meta = list.meta as PageMeta | undefined;
  const filtered = FILTER_KEYS.some((key) => params.has(key));
  const filter = (changes: Record<string, string | string[]>) => update({ ...changes, page: null });
  const sorting: SortingState = [{ id: sort, desc: order === "desc" }];

  const columns: ColumnDef<Lead>[] = [
    {
      id: "fullName",
      header: "Customer",
      enableSorting: true,
      // TanStack only sorts columns that have an accessor; the server does the ordering.
      accessorFn: (row) => row.id,
      cell: ({ row }) => (
        <div className="min-w-0">
          <Link
            href={leadHref(row.original.id)}
            scroll={false}
            className="font-medium hover:underline"
          >
            {row.original.fullName}
          </Link>
          <p className="text-xs text-muted-foreground">{formatPhone(row.original.phone)}</p>
        </div>
      ),
    },
    {
      id: "stage",
      header: "Stage",
      cell: ({ row }) => <StageBadge stage={row.original.stage} />,
    },
    {
      id: "maxBudget",
      header: "Budget",
      enableSorting: true,
      // TanStack only sorts columns that have an accessor; the server does the ordering.
      accessorFn: (row) => row.id,
      cell: ({ row }) => budget(row.original.minBudget, row.original.maxBudget),
    },
    {
      id: "requirement",
      header: "Requirement",
      meta: { className: "hidden xl:table-cell" },
      cell: ({ row }) => (
        <>
          {PROPERTY_TYPE_LABELS[row.original.propertyType]}
          <p className="text-xs text-muted-foreground">
            {row.original.preferredLocation ?? row.original.city}
          </p>
        </>
      ),
    },
    {
      id: "source",
      header: "Source",
      meta: { className: "hidden lg:table-cell" },
      cell: ({ row }) => row.original.source.name,
    },
    {
      id: "assignedTo",
      header: "Salesperson",
      cell: ({ row }) => row.original.assignedTo?.name ?? "Unassigned",
    },
    {
      id: "createdAt",
      header: "Created",
      enableSorting: true,
      // TanStack only sorts columns that have an accessor; the server does the ordering.
      accessorFn: (row) => row.id,
      meta: { className: "hidden lg:table-cell" },
      cell: ({ row }) => formatDate(row.original.createdAt),
    },
  ];

  const exportUrl = withQuery("/api/leads/export", { ...filters, sort, order });

  return (
    <>
      <PageHeader
        title="Leads"
        description={meta ? `${meta.total} matching leads` : undefined}
        actions={
          <a href={exportUrl} className={buttonVariants({ variant: "secondary" })} download>
            <Download aria-hidden />
            Export CSV
          </a>
        }
      />
      <FilterBar className="mb-3">
        <SearchInput
          label="Search leads"
          placeholder="Name, phone, email or ID"
          value={filters.q}
          onChange={(q) => filter({ q })}
        />
        <MultiSelectFilter
          label="Stage"
          value={filters.stage}
          onChange={(stage) => filter({ stage })}
          options={LEAD_STAGES.map((value) => ({ value, label: STAGE_META[value].label }))}
        />
        <MultiSelectFilter
          label="Source"
          value={filters.sourceId}
          onChange={(sourceId) => filter({ sourceId })}
          options={sources.map((source) => ({ value: source.id, label: source.name }))}
        />
        <MultiSelectFilter
          label="Salesperson"
          value={filters.assignedToId}
          onChange={(assignedToId) => filter({ assignedToId })}
          options={[{ value: "unassigned", label: "Unassigned" }, ...people]}
        />
        <MultiSelectFilter
          label="Property type"
          value={filters.propertyType}
          onChange={(propertyType) => filter({ propertyType })}
          options={toOptions(PROPERTY_TYPE_LABELS)}
        />
        <SearchInput
          label="Filter by city"
          placeholder="City"
          className="sm:w-36"
          value={filters.city}
          onChange={(city) => filter({ city })}
        />
        <Select
          aria-label="Archived leads"
          className="w-40"
          value={filters.archived}
          onChange={(event) => filter({ archived: event.target.value })}
          options={[
            { value: "", label: "Active leads" },
            { value: "true", label: "Archived only" },
            { value: "all", label: "All leads" },
          ]}
        />
        {filtered ? (
          <ClearFiltersButton
            onClick={() =>
              update(Object.fromEntries([...FILTER_KEYS, "page"].map((key) => [key, null])))
            }
          />
        ) : null}
      </FilterBar>
      <DataTable
        caption="Leads"
        columns={columns}
        data={list.data ?? []}
        getRowId={(lead) => lead.id}
        loading={list.isLoading && !list.data}
        error={list.error?.message}
        onRetry={list.reload}
        sorting={sorting}
        onSortingChange={(next) =>
          update({ sort: next[0]?.id, order: next[0]?.desc ? "desc" : "asc", page: null })
        }
        onRowClick={(lead) => router.replace(leadHref(lead.id), { scroll: false })}
        empty={
          filtered ? (
            <EmptyState title="No leads match these filters" />
          ) : (
            <EmptyState
              title="No leads yet"
              action={<Button onClick={() => update({ new: "1" })}>Add lead</Button>}
            />
          )
        }
        renderCard={(lead) => (
          <div>
            <div className="flex items-start justify-between gap-2">
              <Link href={leadHref(lead.id)} scroll={false} className="font-medium">
                {lead.fullName}
              </Link>
              <StageBadge stage={lead.stage} />
            </div>
            <p className="text-xs text-muted-foreground">
              {formatPhone(lead.phone)} · {budget(lead.minBudget, lead.maxBudget)} ·{" "}
              {lead.assignedTo?.name ?? "Unassigned"}
            </p>
          </div>
        )}
        pagination={
          meta
            ? {
                ...meta,
                onPageChange: (next) => update({ page: next }),
                onPageSizeChange: (next) => update({ pageSize: next, page: null }),
              }
            : undefined
        }
      />
      {params.get("new") ? (
        <LeadFormDialog
          onClose={() => update({ new: null })}
          onOpenLead={(id) => update({ new: null, lead: id })}
        />
      ) : null}
    </>
  );
}
