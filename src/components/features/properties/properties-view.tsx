"use client";

import type { ColumnDef, SortingState } from "@tanstack/react-table";
import { LayoutGrid, List, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PropertyFormDialog } from "./property-form-dialog";
import { PropertyImage } from "./property-image";
import { useCrm, useMoney } from "@/components/features/shell/crm-context";
import { usePropertyHref } from "@/components/features/shell/use-detail-links";
import { DataTable } from "@/components/shared/data-table";
import {
  ClearFiltersButton,
  FilterBar,
  MultiSelectFilter,
  SearchInput,
} from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { CardGridSkeleton, EmptyState, ErrorState } from "@/components/shared/states";
import { PROPERTY_STATUS_META, PropertyStatusBadge } from "@/components/shared/status-badges";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { useApi } from "@/hooks/use-api";
import { useUrlState } from "@/hooks/use-url-state";
import { withQuery } from "@/lib/api-client";
import { PROPERTY_TYPE_LABELS, toOptions } from "@/lib/format";
import { PROPERTY_STATUSES, type PageMeta, type Property } from "@/types";

const FILTER_KEYS = ["q", "type", "status", "location", "minPrice", "maxPrice", "archived"];

const SORTS = [
  { value: "createdAt:desc", label: "Newest first" },
  { value: "price:asc", label: "Price: low to high" },
  { value: "price:desc", label: "Price: high to low" },
  { value: "name:asc", label: "Name" },
  { value: "areaSqft:desc", label: "Largest area" },
];

export function PropertiesView() {
  const { params, update } = useUrlState();
  const { settings } = useCrm();
  const { money } = useMoney();
  const router = useRouter();
  const href = usePropertyHref();

  const view = params.get("view") === "list" ? "list" : "grid";
  const filters = {
    q: params.get("q") ?? "",
    type: params.getAll("type"),
    status: params.getAll("status"),
    location: params.get("location") ?? "",
    minPrice: params.get("minPrice") ?? "",
    maxPrice: params.get("maxPrice") ?? "",
    archived: params.get("archived") ?? "",
  };
  const sort = params.get("sort") ?? "createdAt";
  const order = params.get("order") ?? "desc";
  const page = Number(params.get("page")) || 1;
  const pageSize = Number(params.get("pageSize")) || settings.pageSize;
  const list = useApi<Property[]>(
    withQuery("/api/properties", { ...filters, sort, order, page, pageSize }),
  );
  const meta = list.meta as PageMeta | undefined;
  const filtered = FILTER_KEYS.some((key) => params.has(key));
  const filter = (changes: Record<string, string | string[]>) => update({ ...changes, page: null });
  const price = (value: string) => value.replace(/\D/g, "");
  const sorting: SortingState = [{ id: sort, desc: order === "desc" }];
  const rooms = (item: Property) => (item.bedrooms ? `${item.bedrooms} BHK · ` : "");

  const columns: ColumnDef<Property>[] = [
    {
      id: "name",
      header: "Property",
      enableSorting: true,
      // TanStack only sorts columns that have an accessor; the server does the ordering.
      accessorFn: (row) => row.id,
      cell: ({ row }) => (
        <>
          <Link href={href(row.original.id)} scroll={false} className="font-medium hover:underline">
            {row.original.name}
          </Link>
          <p className="text-xs text-muted-foreground">
            {row.original.location} · {row.original.builder}
          </p>
        </>
      ),
    },
    {
      id: "type",
      header: "Type",
      cell: ({ row }) => PROPERTY_TYPE_LABELS[row.original.type],
    },
    {
      id: "price",
      header: "Price",
      enableSorting: true,
      // TanStack only sorts columns that have an accessor; the server does the ordering.
      accessorFn: (row) => row.id,
      meta: { align: "right" },
      cell: ({ row }) => money(row.original.price),
    },
    {
      id: "areaSqft",
      header: "Area (sq ft)",
      enableSorting: true,
      // TanStack only sorts columns that have an accessor; the server does the ordering.
      accessorFn: (row) => row.id,
      meta: { align: "right", className: "hidden lg:table-cell" },
      cell: ({ row }) => row.original.areaSqft.toLocaleString("en-IN"),
    },
    {
      id: "status",
      header: "Status",
      cell: ({ row }) => <PropertyStatusBadge status={row.original.status} />,
    },
    {
      id: "interested",
      header: "Interested",
      meta: { align: "right", className: "hidden lg:table-cell" },
      cell: ({ row }) => row.original.interestedCount,
    },
  ];

  const pagination = meta
    ? {
        ...meta,
        onPageChange: (next: number) => update({ page: next }),
        onPageSizeChange: (next: number) => update({ pageSize: next, page: null }),
      }
    : undefined;
  const empty = <EmptyState title={filtered ? "No properties match" : "No properties yet"} />;

  return (
    <>
      <PageHeader
        title="Properties"
        description={meta ? `${meta.total} properties` : undefined}
        actions={
          <>
            <div role="group" aria-label="View" className="flex gap-1">
              <Button
                size="icon"
                variant={view === "grid" ? "secondary" : "ghost"}
                aria-label="Grid view"
                aria-pressed={view === "grid"}
                onClick={() => update({ view: null })}
              >
                <LayoutGrid aria-hidden />
              </Button>
              <Button
                size="icon"
                variant={view === "list" ? "secondary" : "ghost"}
                aria-label="List view"
                aria-pressed={view === "list"}
                onClick={() => update({ view: "list" })}
              >
                <List aria-hidden />
              </Button>
            </div>
            <Button onClick={() => update({ new: "1" })}>
              <Plus aria-hidden />
              Add property
            </Button>
          </>
        }
      />
      <FilterBar className="mb-3">
        <SearchInput label="Search properties" value={filters.q} onChange={(q) => filter({ q })} />
        <MultiSelectFilter
          label="Type"
          value={filters.type}
          onChange={(type) => filter({ type })}
          options={toOptions(PROPERTY_TYPE_LABELS)}
        />
        <MultiSelectFilter
          label="Status"
          value={filters.status}
          onChange={(status) => filter({ status })}
          options={PROPERTY_STATUSES.map((value) => ({
            value,
            label: PROPERTY_STATUS_META[value].label,
          }))}
        />
        <SearchInput
          label="Filter by location"
          icon={false}
          placeholder="Location"
          className="sm:w-36"
          value={filters.location}
          onChange={(location) => filter({ location })}
        />
        <SearchInput
          label="Minimum price in rupees"
          icon={false}
          placeholder="Min price ₹"
          className="sm:w-36"
          delay={600}
          value={filters.minPrice}
          onChange={(value) => filter({ minPrice: price(value) })}
        />
        <SearchInput
          label="Maximum price in rupees"
          icon={false}
          placeholder="Max price ₹"
          className="sm:w-36"
          delay={600}
          value={filters.maxPrice}
          onChange={(value) => filter({ maxPrice: price(value) })}
        />
        <Select
          aria-label="Archived properties"
          className="w-40"
          value={filters.archived}
          onChange={(event) => filter({ archived: event.target.value })}
          options={[
            { value: "", label: "Active" },
            { value: "true", label: "Archived only" },
            { value: "all", label: "All" },
          ]}
        />
        <Select
          aria-label="Sort properties"
          className="w-44"
          value={`${sort}:${order}`}
          onChange={(event) => {
            const [nextSort, nextOrder] = event.target.value.split(":");
            filter({ sort: nextSort ?? "", order: nextOrder ?? "" });
          }}
          options={SORTS}
        />
        {filtered ? (
          <ClearFiltersButton
            onClick={() =>
              update(Object.fromEntries([...FILTER_KEYS, "page"].map((key) => [key, null])))
            }
          />
        ) : null}
      </FilterBar>

      {view === "list" ? (
        <DataTable
          caption="Properties"
          columns={columns}
          data={list.data ?? []}
          getRowId={(item) => item.id}
          loading={list.isLoading && !list.data}
          error={list.error?.message}
          onRetry={list.reload}
          sorting={sorting}
          onSortingChange={(next) =>
            update({ sort: next[0]?.id, order: next[0]?.desc ? "desc" : "asc", page: null })
          }
          onRowClick={(item) => router.replace(href(item.id), { scroll: false })}
          empty={empty}
          pagination={pagination}
        />
      ) : list.error ? (
        <ErrorState message={list.error.message} onRetry={list.reload} />
      ) : !list.data ? (
        <CardGridSkeleton />
      ) : list.data.length === 0 ? (
        empty
      ) : (
        <>
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {list.data.map((item) => (
              <li
                key={item.id}
                className="overflow-hidden rounded-xl border border-border bg-card focus-within:border-primary hover:border-primary"
              >
                <Link href={href(item.id)} scroll={false} className="block">
                  <PropertyImage property={item} className="h-36" />
                  <div className="space-y-1 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="truncate text-sm font-semibold">{item.name}</h2>
                      <PropertyStatusBadge status={item.status} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {PROPERTY_TYPE_LABELS[item.type]} · {item.location}
                    </p>
                    <p className="text-base font-semibold tabular-nums">{money(item.price)}</p>
                    <p className="text-xs text-muted-foreground">
                      {rooms(item)}
                      {item.areaSqft.toLocaleString("en-IN")} sq ft · {item.interestedCount}{" "}
                      interested
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          {pagination ? (
            <div className="mt-3 rounded-xl border border-border bg-card [&>nav]:border-t-0">
              <Pagination {...pagination} />
            </div>
          ) : null}
        </>
      )}
      {params.get("new") ? (
        <PropertyFormDialog
          onClose={() => update({ new: null })}
          onCreated={(id) => update({ new: null, property: id })}
        />
      ) : null}
    </>
  );
}
