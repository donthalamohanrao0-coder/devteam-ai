"use client";

import { ChartColumn, Table2 } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

export type ChartTableData = {
  columns: readonly string[];
  /** Pre-formatted cells; the first column is the category label. */
  rows: readonly (readonly (string | number)[])[];
};

/** Frame for one chart with loading, error, empty states and a table alternative. */
export function ChartPanel({
  title,
  description,
  table,
  loading = false,
  error,
  onRetry,
  isEmpty = false,
  emptyMessage = "No data for this period.",
  height = 260,
  className,
  children,
}: {
  title: string;
  description?: ReactNode;
  table: ChartTableData;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  isEmpty?: boolean;
  emptyMessage?: string;
  height?: number;
  className?: string;
  /** Usually a Recharts <ResponsiveContainer width="100%" height="100%">. */
  children: ReactNode;
}) {
  const [showTable, setShowTable] = useState(false);
  const titleId = useId();
  const ready = !loading && !error && !isEmpty;
  return (
    <Card className={cn("flex min-w-0 flex-col", className)} role="group" aria-labelledby={titleId}>
      <CardHeader>
        <div className="min-w-0">
          <CardTitle id={titleId}>{title}</CardTitle>
          {description ? <CardDescription>{description}</CardDescription> : null}
        </div>
        {ready ? (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-pressed={showTable}
            aria-label={`Show ${title} as a table`}
            title={showTable ? "Show chart" : "Show table"}
            onClick={() => setShowTable((value) => !value)}
          >
            {showTable ? <ChartColumn aria-hidden /> : <Table2 aria-hidden />}
          </Button>
        ) : null}
      </CardHeader>
      <div className="p-4">
        <div style={{ height }} className="min-w-0">
          {loading ? (
            <Skeleton className="size-full" />
          ) : error ? (
            <ErrorState message={error} onRetry={onRetry} />
          ) : isEmpty ? (
            <EmptyState title={emptyMessage} className="h-full justify-center" />
          ) : showTable ? (
            <div className="h-full overflow-auto">
              <Table>
                <caption className="sr-only">{title}</caption>
                <TableHeader>
                  <TableRow>
                    {table.columns.map((column, index) => (
                      <TableHead key={column} className={cn(index > 0 && "text-right")}>
                        {column}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {table.rows.map((row, rowIndex) => (
                    <TableRow key={rowIndex}>
                      {row.map((cell, index) => (
                        <TableCell
                          key={index}
                          className={cn("h-8 py-1", index > 0 && "text-right tabular-nums")}
                        >
                          {cell}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            children
          )}
        </div>
      </div>
    </Card>
  );
}

type TooltipEntry = { name?: unknown; value?: unknown; color?: string; dataKey?: unknown };

/** Use as <Tooltip content={<ChartTooltip formatValue={...} />} />. */
export function ChartTooltip({
  active,
  payload,
  label,
  formatValue = String,
}: {
  active?: boolean;
  payload?: readonly TooltipEntry[];
  label?: unknown;
  formatValue?: (value: number) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 text-xs shadow-overlay">
      {label !== undefined && label !== "" ? <p className="font-medium">{String(label)}</p> : null}
      {payload.map((entry, index) => (
        <p key={index} className="mt-1 flex items-center gap-2">
          <span aria-hidden className="size-2 rounded-sm" style={{ background: entry.color }} />
          <span className="text-muted-foreground">{String(entry.name ?? "")}</span>
          <span className="ml-auto font-medium tabular-nums">
            {formatValue(Number(entry.value))}
          </span>
        </p>
      ))}
    </div>
  );
}

export function ChartLegend({
  items,
  className,
}: {
  items: readonly { label: string; color: string; value?: ReactNode }[];
  className?: string;
}) {
  return (
    <ul className={cn("flex flex-wrap gap-x-4 gap-y-1 text-xs", className)}>
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-1.5">
          <span aria-hidden className="size-2 rounded-sm" style={{ background: item.color }} />
          <span className="text-muted-foreground">{item.label}</span>
          {item.value !== undefined ? (
            <span className="font-medium tabular-nums">{item.value}</span>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
