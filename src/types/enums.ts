export const LEAD_STAGES = [
  "NEW",
  "CONTACTED",
  "QUALIFIED",
  "SITE_VISIT_SCHEDULED",
  "NEGOTIATION",
  "CLOSED_WON",
  "CLOSED_LOST",
] as const;
export type LeadStage = (typeof LEAD_STAGES)[number];

export const PROPERTY_TYPES = [
  "APARTMENT",
  "VILLA",
  "INDEPENDENT_HOUSE",
  "RESIDENTIAL_PLOT",
  "COMMERCIAL",
] as const;
export type PropertyType = (typeof PROPERTY_TYPES)[number];

export const PROPERTY_STATUSES = ["AVAILABLE", "RESERVED", "SOLD", "INACTIVE"] as const;
export type PropertyStatus = (typeof PROPERTY_STATUSES)[number];

export const PURCHASE_TIMELINES = [
  "WITHIN_30_DAYS",
  "DAYS_31_90",
  "DAYS_91_180",
  "OVER_180_DAYS",
  "UNKNOWN",
] as const;
export type PurchaseTimeline = (typeof PURCHASE_TIMELINES)[number];

export const FOLLOW_UP_TYPES = ["PHONE_CALL", "WHATSAPP", "EMAIL", "MEETING", "REMINDER"] as const;
export type FollowUpType = (typeof FOLLOW_UP_TYPES)[number];

export const FOLLOW_UP_STATUSES = ["PENDING", "COMPLETED", "CANCELLED"] as const;
export type FollowUpStatus = (typeof FOLLOW_UP_STATUSES)[number];

export const VISIT_STATUSES = ["SCHEDULED", "COMPLETED", "CANCELLED"] as const;
export type VisitStatus = (typeof VISIT_STATUSES)[number];

export const ACTIVITY_TYPES = [
  "LEAD_CREATED",
  "LEAD_UPDATED",
  "LEAD_ARCHIVED",
  "LEAD_RESTORED",
  "STAGE_CHANGED",
  "SALESPERSON_ASSIGNED",
  "NOTE_ADDED",
  "FOLLOW_UP_SCHEDULED",
  "FOLLOW_UP_UPDATED",
  "FOLLOW_UP_COMPLETED",
  "FOLLOW_UP_CANCELLED",
  "VISIT_SCHEDULED",
  "VISIT_RESCHEDULED",
  "VISIT_COMPLETED",
  "VISIT_CANCELLED",
  "PROPERTY_LINKED",
  "PROPERTY_UNLINKED",
  "DEAL_CLOSED_WON",
  "DEAL_CLOSED_LOST",
] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number];

export const CURRENCY_STYLES = ["COMPACT", "FULL"] as const;
export type CurrencyStyle = (typeof CURRENCY_STYLES)[number];

export const DATE_RANGE_PRESETS = ["today", "7d", "30d", "month", "custom"] as const;
export type DateRangePreset = (typeof DATE_RANGE_PRESETS)[number];

export const REPORT_TYPES = [
  "sources",
  "salespeople",
  "conversion",
  "property-demand",
  "deal-value",
  "follow-ups",
  "site-visits",
] as const;
export type ReportType = (typeof REPORT_TYPES)[number];
