/** Response shapes. All timestamps are ISO 8601 UTC strings; money is whole rupees. */
import type {
  ActivityType,
  CurrencyStyle,
  DateRangePreset,
  FollowUpStatus,
  FollowUpType,
  LeadStage,
  PropertyStatus,
  PropertyType,
  PurchaseTimeline,
  ReportType,
  VisitStatus,
} from "./enums";

export interface SalespersonRef {
  id: string;
  name: string;
  isActive: boolean;
}

export interface SourceRef {
  id: string;
  name: string;
}

export interface LeadRef {
  id: string;
  code: string;
  fullName: string;
  phone: string;
  stage: LeadStage;
  archivedAt: string | null;
}

export interface PropertyRef {
  id: string;
  code: string;
  name: string;
  location: string;
}

export interface NextFollowUp {
  id: string;
  type: FollowUpType;
  dueAt: string;
}

export interface Lead {
  id: string;
  code: string;
  fullName: string;
  phone: string;
  phoneNormalized: string;
  email: string | null;
  city: string;
  preferredLocation: string | null;
  minBudget: number | null;
  maxBudget: number | null;
  propertyType: PropertyType;
  purchaseTimeline: PurchaseTimeline;
  sourceId: string;
  source: SourceRef;
  stage: LeadStage;
  assignedToId: string | null;
  assignedTo: SalespersonRef | null;
  requirements: string | null;
  closedDealValue: number | null;
  closingDate: string | null;
  lostReason: string | null;
  lostAt: string | null;
  archivedAt: string | null;
  nextFollowUp: NextFollowUp | null;
  createdAt: string;
  updatedAt: string;
}

export interface Note {
  id: string;
  leadId: string;
  body: string;
  authorId: string | null;
  author: SalespersonRef | null;
  createdAt: string;
}

export interface Activity {
  id: string;
  leadId: string;
  type: ActivityType;
  summary: string;
  metadata: Record<string, unknown> | null;
  actor: SalespersonRef | null;
  occurredAt: string;
}

export interface ActivityWithLead extends Activity {
  lead: LeadRef;
}

export interface FollowUp {
  id: string;
  leadId: string;
  lead: LeadRef;
  assignedToId: string;
  assignedTo: SalespersonRef;
  type: FollowUpType;
  dueAt: string;
  status: FollowUpStatus;
  isOverdue: boolean;
  notes: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
}

export interface SiteVisit {
  id: string;
  leadId: string;
  lead: LeadRef;
  propertyId: string;
  property: PropertyRef;
  assignedToId: string;
  assignedTo: SalespersonRef;
  startAt: string;
  endAt: string;
  durationMinutes: number;
  status: VisitStatus;
  meetingDetails: string | null;
  feedback: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
}

export interface Property {
  id: string;
  code: string;
  name: string;
  type: PropertyType;
  location: string;
  city: string;
  builder: string;
  price: number;
  areaSqft: number;
  bedrooms: number | null;
  bathrooms: number | null;
  status: PropertyStatus;
  description: string;
  amenities: string[];
  imageRef: string | null;
  archivedAt: string | null;
  interestedCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface InterestedLead extends LeadRef {
  assignedTo: SalespersonRef | null;
  linkedAt: string;
}

export interface PropertyDetail extends Property {
  interestedLeads: InterestedLead[];
}

export interface LinkedProperty extends Property {
  linkedAt: string;
}

export interface LeadDetail extends Lead {
  notes: Note[];
  properties: LinkedProperty[];
  followUps: FollowUp[];
  siteVisits: SiteVisit[];
}

export interface PipelineCard {
  id: string;
  code: string;
  fullName: string;
  stage: LeadStage;
  minBudget: number | null;
  maxBudget: number | null;
  propertyType: PropertyType;
  source: SourceRef;
  assignedTo: SalespersonRef | null;
  closedDealValue: number | null;
  nextFollowUp: NextFollowUp | null;
}

export interface PipelineColumn {
  stage: LeadStage;
  count: number;
  /** Open stages: sum of maxBudget. CLOSED_WON: sum of closedDealValue. CLOSED_LOST: sum of maxBudget. */
  value: number;
  leads: PipelineCard[];
}

export interface Pipeline {
  columns: PipelineColumn[];
}

export interface SalespersonStats {
  assignedLeads: number;
  openLeads: number;
  closedWon: number;
  closedLost: number;
  /** Percent 0-100 with one decimal; null when nothing is won or lost. */
  conversionRate: number | null;
  closedValue: number;
  pendingFollowUps: number;
  overdueFollowUps: number;
  upcomingVisits: number;
}

export interface Salesperson {
  id: string;
  name: string;
  email: string;
  phone: string;
  jobTitle: string;
  isActive: boolean;
  createdAt: string;
  stats: SalespersonStats;
}

export interface SalespersonDetail extends Salesperson {
  leads: Lead[];
}

export interface LeadSource {
  id: string;
  name: string;
  isActive: boolean;
  sortOrder: number;
  leadCount: number;
}

export interface AgencySettings {
  agencyName: string;
  email: string;
  phone: string;
  address: string;
  currency: "INR";
  timezone: "Asia/Kolkata";
  pageSize: number;
  currencyStyle: CurrencyStyle;
  updatedAt: string;
}

export interface DateRangeInfo {
  preset: DateRangePreset;
  /** IST calendar dates, inclusive. */
  from: string;
  to: string;
}

export interface SalespersonPerformance {
  salespersonId: string;
  name: string;
  /** Leads created in the range and assigned to this person. */
  leads: number;
  won: number;
  lost: number;
  closedValue: number;
  conversionRate: number | null;
}

export interface Dashboard {
  range: DateRangeInfo;
  metrics: {
    totalLeads: number;
    newLeadsThisMonth: number;
    qualifiedLeads: number;
    scheduledSiteVisits: number;
    activeOpportunities: number;
    closedDeals: number;
    closedDealValue: number;
    conversionRate: number | null;
    upcomingFollowUps: number;
    overdueFollowUps: number;
  };
  charts: {
    leadTrend: { date: string; count: number }[];
    leadsBySource: { sourceId: string; name: string; count: number }[];
    pipeline: { stage: LeadStage; count: number }[];
    monthlyClosedValue: { month: string; value: number; deals: number }[];
    salespersonPerformance: SalespersonPerformance[];
    propertyPreferences: { propertyType: PropertyType; count: number }[];
  };
  sections: {
    recentActivity: ActivityWithLead[];
    upcomingVisits: SiteVisit[];
    priorityFollowUps: FollowUp[];
    recentLeads: Lead[];
    topSalespeople: SalespersonPerformance[];
  };
}

export type ReportColumnKind = "text" | "number" | "currency" | "percent";

export type ReportRow = Record<string, string | number | null>;

export interface Report {
  type: ReportType;
  range: DateRangeInfo;
  columns: { key: string; label: string; kind: ReportColumnKind }[];
  rows: ReportRow[];
  totals: ReportRow | null;
}
