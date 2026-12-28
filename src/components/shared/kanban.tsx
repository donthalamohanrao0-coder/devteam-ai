import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Horizontal scroller for the pipeline columns. */
export function KanbanBoard({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div
      role="group"
      aria-label={label}
      tabIndex={0}
      className="flex snap-x items-stretch gap-3 overflow-x-auto pb-2"
    >
      {children}
    </div>
  );
}

/** Pass the dnd-kit droppable `ref` to the column; `isOver` highlights it. */
export function KanbanColumn({
  title,
  count,
  valueLabel,
  value,
  color,
  isOver = false,
  className,
  children,
  ...props
}: Omit<ComponentProps<"section">, "title"> & {
  title: string;
  count: number;
  /** "Budget potential" or "Closed deal value". */
  valueLabel?: string;
  value?: ReactNode;
  /** Stage colour, see STAGE_CHART_COLORS. */
  color?: string;
  isOver?: boolean;
}) {
  return (
    <section
      aria-label={`${title}, ${count} ${count === 1 ? "lead" : "leads"}`}
      className={cn(
        "flex w-72 shrink-0 snap-start flex-col rounded-xl border border-border bg-secondary",
        isOver && "border-primary bg-accent",
        className,
      )}
      {...props}
    >
      <header className="px-3 pt-3 pb-2">
        <div className="flex items-center gap-2">
          <span aria-hidden className="size-2 rounded-full" style={{ background: color }} />
          <h2 className="truncate text-[13px] font-semibold">{title}</h2>
          <span className="ml-auto rounded bg-card px-1.5 text-xs font-medium tabular-nums">
            {count}
          </span>
        </div>
        {value !== undefined ? (
          <p className="mt-1 text-xs text-muted-foreground">
            {valueLabel}: <span className="font-medium text-foreground tabular-nums">{value}</span>
          </p>
        ) : null}
      </header>
      <div className="flex max-h-[calc(100dvh-18rem)] min-h-40 flex-1 flex-col gap-2 overflow-y-auto px-2 pb-2">
        {children}
      </div>
    </section>
  );
}

/**
 * Pass the dnd-kit sortable/draggable `ref`, `style`, `attributes` and `listeners`
 * straight to this element. `actions` holds the "Move to stage" menu.
 */
export function KanbanCard({
  title,
  actions,
  badges,
  details,
  footer,
  isDragging = false,
  className,
  ...props
}: Omit<ComponentProps<"article">, "title"> & {
  /** Usually a button or link that opens the customer. */
  title: ReactNode;
  actions?: ReactNode;
  badges?: ReactNode;
  details?: ReactNode;
  footer?: ReactNode;
  isDragging?: boolean;
}) {
  return (
    <article
      className={cn(
        "rounded-lg border border-border bg-card p-3 text-left",
        isDragging && "border-primary opacity-70 shadow-overlay",
        className,
      )}
      {...props}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="min-w-0 truncate text-[13px] font-semibold">{title}</h3>
        {actions ? <div className="-mt-1 -mr-1 shrink-0">{actions}</div> : null}
      </div>
      {details ? <div className="mt-1 text-xs text-muted-foreground">{details}</div> : null}
      {badges ? <div className="mt-2 flex flex-wrap gap-1">{badges}</div> : null}
      {footer ? (
        <div className="mt-2 flex items-center justify-between gap-2 border-t border-border pt-2 text-xs text-muted-foreground">
          {footer}
        </div>
      ) : null}
    </article>
  );
}
