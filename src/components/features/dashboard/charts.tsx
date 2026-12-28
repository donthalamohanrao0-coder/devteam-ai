"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useCrm } from "@/components/features/shell/crm-context";
import { ChartPanel, ChartTooltip } from "@/components/shared/chart-panel";
import {
  chartAxisProps,
  chartColor,
  chartColorFor,
  chartGridProps,
  PROPERTY_TYPE_CHART_COLORS,
  STAGE_CHART_COLORS,
} from "@/components/shared/chart-theme";
import { STAGE_META } from "@/components/shared/status-badges";
import { formatDate, formatRupees, PROPERTY_TYPE_LABELS } from "@/lib/format";
import type { Dashboard } from "@/types";

const monthFormat = new Intl.DateTimeFormat("en-IN", {
  month: "short",
  year: "2-digit",
  timeZone: "UTC",
});
const monthLabel = (month: string) =>
  monthFormat.format(new Date(`${month.slice(0, 7)}-01T00:00:00Z`));
const dayLabel = (date: string) => formatDate(`${date}T12:00:00+05:30`).replace(/ \d{4}$/, "");

/** Horizontal bars with one row per category. */
function CategoryBars({
  data,
  name,
}: {
  data: { label: string; value: number; color: string }[];
  name: string;
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout="vertical" margin={{ left: 8, right: 16 }}>
        <CartesianGrid {...chartGridProps} vertical horizontal={false} />
        <XAxis {...chartAxisProps} type="number" allowDecimals={false} />
        <YAxis {...chartAxisProps} type="category" dataKey="label" width={124} interval={0} />
        <Tooltip cursor={false} content={<ChartTooltip />} />
        <Bar dataKey="value" name={name} radius={[0, 4, 4, 0]} isAnimationActive={false}>
          {data.map((item) => (
            <Cell key={item.label} fill={item.color} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function DashboardCharts({ charts }: { charts: Dashboard["charts"] }) {
  const { sources } = useCrm();
  const sourceOrder = [...sources].sort((a, b) => a.sortOrder - b.sortOrder).map((s) => s.id);
  const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

  const trend = charts.leadTrend.map((item) => ({ ...item, label: dayLabel(item.date) }));
  const bySource = charts.leadsBySource.map((item) => ({
    label: item.name,
    value: item.count,
    color: chartColorFor(item.sourceId, sourceOrder),
  }));
  const pipeline = charts.pipeline.map((item) => ({
    label: STAGE_META[item.stage].label,
    value: item.count,
    color: STAGE_CHART_COLORS[item.stage],
  }));
  const preferences = charts.propertyPreferences.map((item) => ({
    label: PROPERTY_TYPE_LABELS[item.propertyType],
    value: item.count,
    color: PROPERTY_TYPE_CHART_COLORS[item.propertyType],
  }));
  const monthly = charts.monthlyClosedValue.map((item) => ({
    ...item,
    label: monthLabel(item.month),
  }));
  const team = charts.salespersonPerformance;
  const categoryTable = (column: string, data: { label: string; value: number }[]) => ({
    columns: [column, "Leads"],
    rows: data.map((item) => [item.label, item.value]),
  });

  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      <ChartPanel
        title="Lead acquisition"
        description="New leads per day, selected period"
        className="md:col-span-2"
        isEmpty={sum(trend.map((item) => item.count)) === 0}
        table={{ columns: ["Date", "New leads"], rows: trend.map((i) => [i.label, i.count]) }}
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={trend} margin={{ left: -16, right: 8 }}>
            <CartesianGrid {...chartGridProps} />
            <XAxis {...chartAxisProps} dataKey="label" minTickGap={24} />
            <YAxis {...chartAxisProps} allowDecimals={false} />
            <Tooltip content={<ChartTooltip />} />
            <Area
              dataKey="count"
              name="New leads"
              stroke={chartColor(0)}
              fill={chartColor(0)}
              fillOpacity={0.12}
              strokeWidth={2}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </ChartPanel>
      <ChartPanel
        title="Leads by source"
        description="Selected period"
        isEmpty={sum(bySource.map((item) => item.value)) === 0}
        table={categoryTable("Source", bySource)}
      >
        <CategoryBars data={bySource} name="Leads" />
      </ChartPanel>
      <ChartPanel
        title="Pipeline distribution"
        description="Current leads by stage"
        isEmpty={sum(pipeline.map((item) => item.value)) === 0}
        table={categoryTable("Stage", pipeline)}
      >
        <CategoryBars data={pipeline} name="Leads" />
      </ChartPanel>
      <ChartPanel
        title="Closed deal value by month"
        description="Last 12 months, sale value of won deals"
        className="md:col-span-2"
        isEmpty={sum(monthly.map((item) => item.value)) === 0}
        table={{
          columns: ["Month", "Deals", "Closed deal value"],
          rows: monthly.map((i) => [i.label, i.deals, formatRupees(i.value)]),
        }}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={monthly} margin={{ left: 8, right: 8 }}>
            <CartesianGrid {...chartGridProps} />
            <XAxis {...chartAxisProps} dataKey="label" minTickGap={8} />
            <YAxis
              {...chartAxisProps}
              width={72}
              tickFormatter={(value: number) => formatRupees(value)}
            />
            <Tooltip cursor={false} content={<ChartTooltip formatValue={formatRupees} />} />
            <Bar
              dataKey="value"
              name="Closed deal value"
              fill={chartColor(0)}
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </ChartPanel>
      <ChartPanel
        title="Salesperson performance"
        description="Leads assigned and deals won, selected period"
        height={320}
        className="md:col-span-2"
        isEmpty={sum(team.map((item) => item.leads + item.won)) === 0}
        table={{
          columns: ["Salesperson", "Leads", "Won", "Closed deal value"],
          rows: team.map((i) => [i.name, i.leads, i.won, formatRupees(i.closedValue)]),
        }}
      >
        <ResponsiveContainer width="100%" height="100%">
          {/* Horizontal bars keep names readable on phones. */}
          <BarChart data={team} layout="vertical" margin={{ left: 8, right: 16 }}>
            <CartesianGrid {...chartGridProps} vertical horizontal={false} />
            <XAxis {...chartAxisProps} type="number" allowDecimals={false} />
            <YAxis
              {...chartAxisProps}
              type="category"
              dataKey="name"
              width={104}
              interval={0}
              tickFormatter={(name: string) => name.split(" ")[0] ?? name}
            />
            <Tooltip cursor={false} content={<ChartTooltip />} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="leads" name="Leads" fill={chartColor(0)} isAnimationActive={false} />
            <Bar dataKey="won" name="Won" fill={chartColor(5)} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </ChartPanel>
      <ChartPanel
        title="Property type preferences"
        description="Leads in the selected period"
        className="md:col-span-2 xl:col-span-1"
        isEmpty={sum(preferences.map((item) => item.value)) === 0}
        table={categoryTable("Property type", preferences)}
      >
        <CategoryBars data={preferences} name="Leads" />
      </ChartPanel>
    </div>
  );
}
