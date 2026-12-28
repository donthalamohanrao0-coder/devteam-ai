import { Badge, type BadgeTone } from "@/components/ui/badge";

export const STAGE_META = {
  NEW: { label: "New Lead", tone: "info" },
  CONTACTED: { label: "Contacted", tone: "violet" },
  QUALIFIED: { label: "Qualified", tone: "warning" },
  SITE_VISIT_SCHEDULED: { label: "Site Visit Scheduled", tone: "info" },
  NEGOTIATION: { label: "Negotiation", tone: "warning" },
  CLOSED_WON: { label: "Closed Won", tone: "success" },
  CLOSED_LOST: { label: "Closed Lost", tone: "danger" },
} as const satisfies Record<string, { label: string; tone: BadgeTone }>;

export const PROPERTY_STATUS_META = {
  AVAILABLE: { label: "Available", tone: "success" },
  RESERVED: { label: "Reserved", tone: "warning" },
  SOLD: { label: "Sold", tone: "info" },
  INACTIVE: { label: "Inactive", tone: "neutral" },
} as const satisfies Record<string, { label: string; tone: BadgeTone }>;

export const FOLLOW_UP_STATUS_META = {
  PENDING: { label: "Pending", tone: "info" },
  OVERDUE: { label: "Overdue", tone: "danger" },
  COMPLETED: { label: "Completed", tone: "success" },
  CANCELLED: { label: "Cancelled", tone: "neutral" },
} as const satisfies Record<string, { label: string; tone: BadgeTone }>;

export const VISIT_STATUS_META = {
  SCHEDULED: { label: "Scheduled", tone: "info" },
  COMPLETED: { label: "Completed", tone: "success" },
  CANCELLED: { label: "Cancelled", tone: "neutral" },
} as const satisfies Record<string, { label: string; tone: BadgeTone }>;

function StatusBadge({ label, tone }: { label: string; tone: BadgeTone }) {
  return (
    <Badge tone={tone}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {label}
    </Badge>
  );
}

export function StageBadge({ stage }: { stage: keyof typeof STAGE_META }) {
  return <StatusBadge {...STAGE_META[stage]} />;
}

export function PropertyStatusBadge({ status }: { status: keyof typeof PROPERTY_STATUS_META }) {
  return <StatusBadge {...PROPERTY_STATUS_META[status]} />;
}

/** Pass "OVERDUE" for a pending follow-up whose due time has passed. */
export function FollowUpStatusBadge({ status }: { status: keyof typeof FOLLOW_UP_STATUS_META }) {
  return <StatusBadge {...FOLLOW_UP_STATUS_META[status]} />;
}

export function VisitStatusBadge({ status }: { status: keyof typeof VISIT_STATUS_META }) {
  return <StatusBadge {...VISIT_STATUS_META[status]} />;
}

export function ActiveBadge({ active }: { active: boolean }) {
  return (
    <StatusBadge label={active ? "Active" : "Inactive"} tone={active ? "success" : "neutral"} />
  );
}
