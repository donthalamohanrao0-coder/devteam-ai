"use client";

import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
  type RowData,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import type { MouseEvent, ReactNode } from "react";
import { Pagination, type PaginationProps } from "@/components/shared/pagination";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/shared/states";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

declare module "@tanstack/react-table" {
  // The type parameters must match the library's declaration.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    align?: "right";
    /** Classes for header and cells, for example "hidden lg:table-cell". */
    className?: string;
  }
}

/**
 * Server-driven table: sorting and pagination are controlled by the caller.
 * A column sorts only when it sets `enableSorting: true`; its id is the API sort field.
 */
export function DataTable<TData>({
  columns,
  data,
  caption,
  getRowId,
  loading = false,
  error,
  onRetry,
  empty,
  sorting = [],
  onSortingChange,
  onRowClick,
  renderCard,
  pagination,
  maxHeight = "calc(100dvh - 17rem)",
}: {
  columns: ColumnDef<TData>[];
  data: TData[];
  /** Screen-reader name of the table. */
  caption: string;
  getRowId?: (row: TData) => string;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  empty?: ReactNode;
  sorting?: SortingState;
  onSortingChange?: (sorting: SortingState) => void;
  onRowClick?: (row: TData) => void;
  /** Card layout used below 768px instead of the scrolling table. */
  renderCard?: (row: TData) => ReactNode;
  pagination?: PaginationProps;
  maxHeight?: string;
}) {
  // eslint-disable-next-line react-hooks/incompatible-library -- TanStack Table is not memo-safe.
  const table = useReactTable({
    data,
    columns,
    getRowId,
    state: { sorting },
    manualSorting: true,
    manualPagination: true,
    defaultColumn: { enableSorting: false },
    getCoreRowModel: getCoreRowModel(),
  });

  function sortBy(id: string) {
    const current = sorting.find((item) => item.id === id);
    onSortingChange?.([{ id, desc: current ? !current.desc : false }]);
  }

  function handleRowClick(event: MouseEvent, row: TData) {
    const target = event.target as HTMLElement;
    // Controls inside a row keep their own behaviour.
    if (target.closest("a, button, input, select, label, [role='menu']")) return;
    onRowClick?.(row);
  }

  const rows = table.getRowModel().rows;

  let body: ReactNode = null;
  if (loading) body = <TableSkeleton columns={Math.min(columns.length, 6)} />;
  else if (error) body = <ErrorState message={error} onRetry={onRetry} />;
  else if (!rows.length) body = empty ?? <EmptyState title="No records found" />;

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      {body ?? (
        <>
          {renderCard ? (
            <ul aria-label={caption} className="divide-y divide-border md:hidden">
              {rows.map((row) => (
                <li
                  key={row.id}
                  className={cn("p-3", onRowClick && "cursor-pointer")}
                  onClick={(event) => handleRowClick(event, row.original)}
                >
                  {renderCard(row.original)}
                </li>
              ))}
            </ul>
          ) : null}
          <div
            className={cn("overflow-auto", renderCard && "hidden md:block")}
            style={{ maxHeight }}
          >
            <Table>
              <caption className="sr-only">{caption}</caption>
              <TableHeader>
                {table.getHeaderGroups().map((group) => (
                  <TableRow key={group.id}>
                    {group.headers.map((header) => {
                      const meta = header.column.columnDef.meta;
                      const sortable = header.column.getCanSort() && Boolean(onSortingChange);
                      const sorted = header.column.getIsSorted();
                      const content = flexRender(
                        header.column.columnDef.header,
                        header.getContext(),
                      );
                      const SortIcon =
                        sorted === "asc" ? ArrowUp : sorted === "desc" ? ArrowDown : ChevronsUpDown;
                      return (
                        <TableHead
                          key={header.id}
                          aria-sort={
                            sorted ? (sorted === "asc" ? "ascending" : "descending") : undefined
                          }
                          className={cn(meta?.align === "right" && "text-right", meta?.className)}
                        >
                          {sortable ? (
                            <button
                              type="button"
                              onClick={() => sortBy(header.column.id)}
                              className="inline-flex items-center gap-1 rounded font-medium hover:text-foreground"
                            >
                              {content}
                              <SortIcon aria-hidden className="size-3.5" />
                            </button>
                          ) : (
                            content
                          )}
                        </TableHead>
                      );
                    })}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow
                    key={row.id}
                    className={cn(onRowClick && "cursor-pointer hover:bg-[#f9fafb]")}
                    onClick={(event) => handleRowClick(event, row.original)}
                  >
                    {row.getVisibleCells().map((cell) => {
                      const meta = cell.column.columnDef.meta;
                      return (
                        <TableCell
                          key={cell.id}
                          className={cn(
                            meta?.align === "right" && "text-right tabular-nums",
                            meta?.className,
                          )}
                        >
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}
      {pagination && !loading && !error && pagination.total > 0 ? (
        <Pagination {...pagination} />
      ) : null}
    </div>
  );
}
