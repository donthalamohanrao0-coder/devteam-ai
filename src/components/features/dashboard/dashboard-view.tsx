"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { DashboardCharts } from "./charts";
import { useMoney } from "@/components/features/shell/crm-context";
import { useLeadHref } from "@/components/features/shell/use-detail-links";
import { DateRangeFilter, type DateRangeValue } from "@/components/shared/filters";
import { MetricTile } from "@/components/shared/metric-tile";
import { PageHeader } from "@/components/shared/page-header";
import { CardGridSkeleton, EmptyState, ErrorState } from "@/components/shared/states";
import { FollowUpStatusBadge, StageBadge } from "@/components/shared/status-badges";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { useApi } from "@/hooks/use-api";
import { useUrlState } from "@/hooks/use-url-state";
import { withQuery } from "@/lib/api-client";
import { FOLLOW_UP_TYPE_LABELS, formatDate, formatDateTime } from "@/lib/format";
import type { Dashboard } from "@/types";

export function DashboardView() {
  const { params, update } = useUrlState();
  const value: DateRangeValue = {
    range: (params.get("range") as DateRangeValue["range"] | null) ?? "30d",
    from: params.get("from") ?? undefined,
    to: params.get("to") ?? undefined,
  };
  const custom = value.range === "custom";
  // A custom range is requested only once both dates are set and in order.
  const ready = !custom || Boolean(value.from && value.to && value.from <= value.to);
  const dashboard = useApi<Dashboard>(
    ready
      ? withQuery("/api/dashboard", {
          range: value.range,
          from: custom ? value.from : "",
          to: custom ? value.to : "",
        })
      : null,
  );
  const data = dashboard.data;

  return (
    <>
      <PageHeader
        title="Overview"
        description={
          data
            ? `Selected period: ${formatDate(data.range.from)} to ${formatDate(data.range.to)} (IST)`
            : undefined
        }
        actions={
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
        }
      />
      {!ready ? <p className="mb-3 text-muted-foreground">Choose a start and end date.</p> : null}
      {dashboard.error ? (
        <ErrorState message={dashboard.error.message} onRetry={dashboard.reload} />
      ) : !data ? (
        <CardGridSkeleton />
      ) : (
        <div className="space-y-3" aria-busy={dashboard.isLoading}>
          <Metrics metrics={data.metrics} />
          <DashboardCharts charts={data.charts} />
          <Sections sections={data.sections} />
        </div>
      )}
    </>
  );
}

function Metrics({ metrics }: { metrics: Dashboard["metrics"] }) {
  const { money } = useMoney();
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
      <MetricTile label="Total leads" value={metrics.totalLeads} hint="Current" href="/leads" />
      <MetricTile
        label="New leads this month"
        value={metrics.newLeadsThisMonth}
        hint="This month"
      />
      <MetricTile
        label="Qualified leads"
        value={metrics.qualifiedLeads}
        hint="Current"
        href="/leads?stage=QUALIFIED&stage=SITE_VISIT_SCHEDULED&stage=NEGOTIATION"
      />
      <MetricTile
        label="Scheduled site visits"
        value={metrics.scheduledSiteVisits}
        hint="Upcoming"
        href="/site-visits?view=upcoming"
      />
      <MetricTile
        label="Active opportunities"
        value={metrics.activeOpportunities}
        hint="Site visit or negotiation"
        href="/leads?stage=SITE_VISIT_SCHEDULED&stage=NEGOTIATION"
      />
      <MetricTile label="Closed deals" value={metrics.closedDeals} hint="Selected period" />
      <MetricTile
        label="Closed deal value"
        value={
          // Full rupee format is long, so it steps down a size to stay inside the tile.
          <span className={money(metrics.closedDealValue).length > 10 ? "text-lg" : undefined}>
            {money(metrics.closedDealValue)}
          </span>
        }
        hint="Selected period"
      />
      <MetricTile
        label="Conversion rate"
        value={metrics.conversionRate === null ? "—" : `${metrics.conversionRate}%`}
        hint="Won of won and lost"
      />
      <MetricTile
        label="Upcoming follow-ups"
        value={metrics.upcomingFollowUps}
        hint="Current"
        href="/follow-ups?view=upcoming"
      />
      <MetricTile
        label="Overdue follow-ups"
        value={metrics.overdueFollowUps}
        hint="Current"
        tone={metrics.overdueFollowUps > 0 ? "danger" : "default"}
        href="/follow-ups?view=overdue"
      />
    </div>
  );
}

function Section({
  title,
  empty,
  items,
}: {
  title: string;
  empty: string;
  items: { key: string; node: ReactNode }[];
}) {
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      {items.length ? (
        <ul className="divide-y divide-border px-4 py-2">
          {items.map((item) => (
            <li key={item.key} className="py-2 text-[13px]">
              {item.node}
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title={empty} />
      )}
    </Card>
  );
}

function Sections({ sections }: { sections: Dashboard["sections"] }) {
  const { money } = useMoney();
  const leadHref = useLeadHref();
  const link = (id: string, name: string) => (
    <Link href={leadHref(id)} scroll={false} className="font-medium hover:underline">
      {name}
    </Link>
  );
  const meta = (text: ReactNode) => <p className="text-xs text-muted-foreground">{text}</p>;

  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      <Section
        title="Priority follow-ups"
        empty="No pending follow-ups"
        items={sections.priorityFollowUps.map((item) => ({
          key: item.id,
          node: (
            <>
              <div className="flex items-center justify-between gap-2">
                {link(item.leadId, item.lead.fullName)}
                <FollowUpStatusBadge status={item.isOverdue ? "OVERDUE" : item.status} />
              </div>
              {meta(
                `${FOLLOW_UP_TYPE_LABELS[item.type]} · ${formatDateTime(item.dueAt)} · ${item.assignedTo.name}`,
              )}
            </>
          ),
        }))}
      />
      <Section
        title="Upcoming site visits"
        empty="No visits scheduled"
        items={sections.upcomingVisits.map((item) => ({
          key: item.id,
          node: (
            <>
              {link(item.leadId, item.lead.fullName)}
              {meta(`${formatDateTime(item.startAt)} · ${item.property.name}`)}
              {meta(item.assignedTo.name)}
            </>
          ),
        }))}
      />
      <Section
        title="Recent customer activity"
        empty="No activity yet"
        items={sections.recentActivity.map((item) => ({
          key: item.id,
          node: (
            <>
              {link(item.leadId, item.lead.fullName)}
              <p>{item.summary}</p>
              {meta(formatDateTime(item.occurredAt))}
            </>
          ),
        }))}
      />
      <Section
        title="Recent leads"
        empty="No leads yet"
        items={sections.recentLeads.map((item) => ({
          key: item.id,
          node: (
            <>
              <div className="flex items-center justify-between gap-2">
                {link(item.id, item.fullName)}
                <StageBadge stage={item.stage} />
              </div>
              {meta(`${item.source.name} · ${formatDate(item.createdAt)}`)}
            </>
          ),
        }))}
      />
      <Section
        title="Top salespeople"
        empty="No closed deals in this period"
        items={sections.topSalespeople.map((item) => ({
          key: item.salespersonId,
          node: (
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="font-medium">{item.name}</p>
                {meta(`${item.won} won · ${item.leads} new leads`)}
              </div>
              <span className="font-medium tabular-nums">{money(item.closedValue)}</span>
            </div>
          ),
        }))}
      />
    </div>
  );
}
