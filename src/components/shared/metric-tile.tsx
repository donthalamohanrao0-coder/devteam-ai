import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** One headline figure. Lay tiles out in a grid: `grid grid-cols-2 gap-3 xl:grid-cols-5`. */
export function MetricTile({
  label,
  value,
  hint,
  icon: Icon,
  href,
  tone = "default",
  loading = false,
}: {
  label: string;
  value: ReactNode;
  /** Scope of the figure, for example "Current" or "Selected period". */
  hint?: ReactNode;
  icon?: LucideIcon;
  href?: string;
  tone?: "default" | "danger";
  loading?: boolean;
}) {
  const body = (
    <>
      <span className="flex items-center justify-between gap-2 text-xs font-medium text-muted-foreground">
        {label}
        {Icon ? <Icon aria-hidden className="size-4 shrink-0" /> : null}
      </span>
      {loading ? (
        <Skeleton className="mt-2 h-7 w-20" />
      ) : (
        <span
          className={cn(
            "mt-1 block text-[26px] leading-8 font-semibold tracking-tight tabular-nums",
            tone === "danger" && "text-destructive-text",
          )}
        >
          {value}
        </span>
      )}
      {hint ? <span className="mt-0.5 block text-xs text-muted-foreground">{hint}</span> : null}
    </>
  );
  const classes = "block min-w-0 rounded-xl border border-border bg-card px-4 py-3";
  return href ? (
    <Link href={href} className={cn(classes, "hover:border-primary")}>
      {body}
    </Link>
  ) : (
    <div className={classes}>{body}</div>
  );
}
