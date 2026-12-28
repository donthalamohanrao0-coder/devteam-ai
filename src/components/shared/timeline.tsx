import {
  Archive,
  ArchiveRestore,
  ArrowRightLeft,
  BadgeCheck,
  CalendarCheck,
  CircleX,
  Clock,
  Link2,
  Link2Off,
  NotebookPen,
  Pencil,
  UserPlus,
  UserRoundCheck,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";

const ACTIVITY_ICONS: Record<string, LucideIcon> = {
  LEAD_CREATED: UserPlus,
  LEAD_UPDATED: Pencil,
  LEAD_ARCHIVED: Archive,
  LEAD_RESTORED: ArchiveRestore,
  STAGE_CHANGED: ArrowRightLeft,
  SALESPERSON_ASSIGNED: UserRoundCheck,
  NOTE_ADDED: NotebookPen,
  FOLLOW_UP_SCHEDULED: Clock,
  FOLLOW_UP_UPDATED: Clock,
  FOLLOW_UP_COMPLETED: BadgeCheck,
  FOLLOW_UP_CANCELLED: CircleX,
  VISIT_SCHEDULED: CalendarCheck,
  VISIT_RESCHEDULED: CalendarCheck,
  VISIT_COMPLETED: BadgeCheck,
  VISIT_CANCELLED: CircleX,
  PROPERTY_LINKED: Link2,
  PROPERTY_UNLINKED: Link2Off,
  DEAL_CLOSED_WON: BadgeCheck,
  DEAL_CLOSED_LOST: CircleX,
};

export function Timeline({ children }: { children: ReactNode }) {
  return <ol className="flex flex-col">{children}</ol>;
}

export function TimelineItem({
  type,
  title,
  description,
  timestamp,
  dateTime,
}: {
  /** Activity type, used to pick the icon. */
  type: string;
  title: ReactNode;
  description?: ReactNode;
  /** Already formatted in IST. */
  timestamp: string;
  /** ISO value for the <time> element. */
  dateTime: string;
}) {
  const Icon = ACTIVITY_ICONS[type] ?? Clock;
  return (
    <li className="group relative flex gap-3 pb-4 last:pb-0">
      <span
        aria-hidden
        className="absolute top-7 bottom-0 left-3.5 w-px bg-border group-last:hidden"
      />
      <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-border bg-card text-muted-foreground">
        <Icon aria-hidden className="size-3.5" />
      </span>
      <div className="min-w-0 flex-1 pt-1">
        <p className="text-[13px] font-medium break-words">{title}</p>
        {description ? (
          <div className="mt-0.5 text-[13px] break-words whitespace-pre-line text-muted-foreground">
            {description}
          </div>
        ) : null}
        <time dateTime={dateTime} className="mt-0.5 block text-xs text-muted-foreground">
          {timestamp}
        </time>
      </div>
    </li>
  );
}
