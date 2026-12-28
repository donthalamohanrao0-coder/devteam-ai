import { PURCHASE_TIMELINE_LABELS } from "@/types/labels";
import type { ReportType } from "@/types/enums";

export { FOLLOW_UP_TYPE_LABELS, PROPERTY_TYPE_LABELS } from "@/types/labels";
export const TIMELINE_LABELS = PURCHASE_TIMELINE_LABELS;

export const REPORT_LABELS: Record<ReportType, string> = {
  sources: "Lead source performance",
  salespeople: "Salesperson performance",
  conversion: "Conversion rates",
  "property-demand": "Property demand",
  "deal-value": "Closed deal value",
  "follow-ups": "Follow-up completion",
  "site-visits": "Site visit outcomes",
};

export function toOptions<T extends string>(labels: Record<T, string>) {
  return (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }));
}
