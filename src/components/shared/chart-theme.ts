/** Chart colours and Recharts props. Colour follows the category, never its rank. */

export const CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--chart-6)",
  "var(--chart-7)",
  "var(--chart-8)",
] as const;

export const CHART_OTHER_COLOR = "var(--chart-other)";

/** Colour for a category at a stable position in its full (unfiltered) list. */
export function chartColor(index: number): string {
  return CHART_COLORS[index] ?? CHART_OTHER_COLOR;
}

/**
 * Colour for a category key, given every possible key in a fixed order
 * (for lead sources: all sources sorted by sortOrder).
 */
export function chartColorFor(key: string, orderedKeys: readonly string[]): string {
  const index = orderedKeys.indexOf(key);
  return index < 0 ? CHART_OTHER_COLOR : chartColor(index);
}

export const STAGE_CHART_COLORS = {
  NEW: "var(--chart-1)",
  CONTACTED: "var(--chart-7)",
  QUALIFIED: "var(--chart-4)",
  SITE_VISIT_SCHEDULED: "var(--chart-5)",
  NEGOTIATION: "var(--chart-2)",
  CLOSED_WON: "var(--chart-6)",
  CLOSED_LOST: "var(--chart-8)",
} as const;

export const PROPERTY_TYPE_CHART_COLORS = {
  APARTMENT: "var(--chart-1)",
  VILLA: "var(--chart-2)",
  INDEPENDENT_HOUSE: "var(--chart-3)",
  RESIDENTIAL_PLOT: "var(--chart-4)",
  COMMERCIAL: "var(--chart-7)",
} as const;

/** Spread onto <XAxis> / <YAxis>. */
export const chartAxisProps = {
  tick: { fill: "var(--muted-foreground)", fontSize: 12 },
  tickLine: false,
  axisLine: { stroke: "var(--border)" },
} as const;

/** Spread onto <CartesianGrid>. */
export const chartGridProps = { stroke: "var(--chart-grid)", vertical: false } as const;
