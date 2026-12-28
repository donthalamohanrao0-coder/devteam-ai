"use client";

import { Download } from "lucide-react";
import { useMoney } from "@/components/features/shell/crm-context";
import { DateRangeFilter, type DateRangeValue } from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/shared/states";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useApi } from "@/hooks/use-api";
import { useUrlState } from "@/hooks/use-url-state";
import { withQuery } from "@/lib/api-client";
import { formatDate, REPORT_LABELS, toOptions } from "@/lib/format";
import { cn } from "@/lib/utils";
import { REPORT_TYPES, type Report, type ReportColumnKind, type ReportType } from "@/types";

export function ReportsView() {
  const { params, update } = useUrlState();
  const { money } = useMoney();
  const requested = params.get("type") as ReportType | null;
  const type = requested && REPORT_TYPES.includes(requested) ? requested : "sources";
  const value: DateRangeValue = {
    range: (params.get("range") as DateRangeValue["range"] | null) ?? "30d",
    from: params.get("from") ?? undefined,
    to: params.get("to") ?? undefined,
  };
  const custom = value.range === "custom";
  const ready = !custom || Boolean(value.from && value.to && value.from <= value.to);
  const query = {
    type,
    range: value.range,
    from: custom ? value.from : "",
    to: custom ? value.to : "",
  };
  const report = useApi<Report>(ready ? withQuery("/api/reports", query) : null);
  const data = report.data?.type === type ? report.data : undefined;

  function cell(raw: string | number | null | undefined, kind: ReportColumnKind) {
    if (raw === null || raw === undefined || raw === "") return "—";
    if (typeof raw !== "number") return raw;
    if (kind === "currency") return money(raw);
    if (kind === "percent") return `${raw}%`;
    return raw.toLocaleString("en-IN");
  }
  const align = (kind: ReportColumnKind) => (kind === "text" ? "" : "text-right tabular-nums");

  return (
    <>
      <PageHeader
        title="Reports"
        description={
          data ? `${formatDate(data.range.from)} to ${formatDate(data.range.to)} (IST)` : undefined
        }
        actions={
          <>
            <Select
              aria-label="Report"
              className="w-60"
              value={type}
              onChange={(event) => update({ type: event.target.value })}
              options={toOptions(REPORT_LABELS)}
            />
            <DateRangeFilter
              value={value}
              onChange={(next) =>
                update({
                  range: next.range,
                  from: next.range === "custom" ? next.from : null,
                  to: next.range === "custom" ? next.to : null,
                })
              }
            />
            {ready ? (
              <a
                href={withQuery("/api/reports/export", query)}
                className={buttonVariants({ variant: "secondary" })}
                download
              >
                <Download aria-hidden />
                Export CSV
              </a>
            ) : null}
          </>
        }
      />
      <Card className="overflow-hidden">
        {!ready ? (
          <EmptyState title="Choose a start and end date" />
        ) : report.error ? (
          <ErrorState message={report.error.message} onRetry={report.reload} />
        ) : !data ? (
          <TableSkeleton />
        ) : data.rows.length === 0 ? (
          <EmptyState title="No data for this period" />
        ) : (
          <div className="overflow-auto">
            <Table>
              <caption className="sr-only">{REPORT_LABELS[type]}</caption>
              <TableHeader>
                <TableRow>
                  {data.columns.map((column) => (
                    <TableHead key={column.key} className={align(column.kind)}>
                      {column.label}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.rows.map((row, index) => (
                  <TableRow key={index}>
                    {data.columns.map((column) => (
                      <TableCell key={column.key} className={align(column.kind)}>
                        {cell(row[column.key], column.kind)}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
                {data.totals ? (
                  <TableRow className="bg-secondary font-semibold">
                    {data.columns.map((column, index) => (
                      <TableCell key={column.key} className={cn(align(column.kind))}>
                        {index === 0
                          ? (data.totals?.[column.key] ?? "Total")
                          : cell(data.totals?.[column.key], column.kind)}
                      </TableCell>
                    ))}
                  </TableRow>
                ) : null}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>
    </>
  );
}
