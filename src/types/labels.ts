import type {
  ActivityType,
  FollowUpStatus,
  FollowUpType,
  LeadStage,
  PropertyStatus,
  PropertyType,
  PurchaseTimeline,
  VisitStatus,
} from "./enums";

export const LEAD_STAGE_LABELS: Record<LeadStage, string> = {
  NEW: "New Lead",
  CONTACTED: "Contacted",
  QUALIFIED: "Qualified",
  SITE_VISIT_SCHEDULED: "Site Visit Scheduled",
  NEGOTIATION: "Negotiation",
  CLOSED_WON: "Closed Won",
  CLOSED_LOST: "Closed Lost",
};

export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  APARTMENT: "Apartment",
  VILLA: "Villa",
  INDEPENDENT_HOUSE: "Independent House",
  RESIDENTIAL_PLOT: "Residential Plot",
  COMMERCIAL: "Commercial Property",
};

export const PROPERTY_STATUS_LABELS: Record<PropertyStatus, string> = {
  AVAILABLE: "Available",
  RESERVED: "Reserved",
  SOLD: "Sold",
  INACTIVE: "Inactive",
};

export const PURCHASE_TIMELINE_LABELS: Record<PurchaseTimeline, string> = {
  WITHIN_30_DAYS: "Within 30 days",
  DAYS_31_90: "31–90 days",
  DAYS_91_180: "91–180 days",
  OVER_180_DAYS: "More than 180 days",
  UNKNOWN: "Not known",
};

export const FOLLOW_UP_TYPE_LABELS: Record<FollowUpType, string> = {
  PHONE_CALL: "Phone call",
  WHATSAPP: "WhatsApp",
  EMAIL: "Email",
  MEETING: "Meeting",
  REMINDER: "General reminder",
};

export const FOLLOW_UP_STATUS_LABELS: Record<FollowUpStatus, string> = {
  PENDING: "Pending",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export const VISIT_STATUS_LABELS: Record<VisitStatus, string> = {
  SCHEDULED: "Scheduled",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export const ACTIVITY_TYPE_LABELS: Record<ActivityType, string> = {
  LEAD_CREATED: "Lead created",
  LEAD_UPDATED: "Lead updated",
  LEAD_ARCHIVED: "Lead archived",
  LEAD_RESTORED: "Lead restored",
  STAGE_CHANGED: "Stage changed",
  SALESPERSON_ASSIGNED: "Salesperson assigned",
  NOTE_ADDED: "Note added",
  FOLLOW_UP_SCHEDULED: "Follow-up scheduled",
  FOLLOW_UP_UPDATED: "Follow-up updated",
  FOLLOW_UP_COMPLETED: "Follow-up completed",
  FOLLOW_UP_CANCELLED: "Follow-up cancelled",
  VISIT_SCHEDULED: "Site visit scheduled",
  VISIT_RESCHEDULED: "Site visit rescheduled",
  VISIT_COMPLETED: "Site visit completed",
  VISIT_CANCELLED: "Site visit cancelled",
  PROPERTY_LINKED: "Property linked",
  PROPERTY_UNLINKED: "Property removed",
  DEAL_CLOSED_WON: "Deal closed won",
  DEAL_CLOSED_LOST: "Deal closed lost",
};
