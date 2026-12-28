"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type DialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  /** Sticky action row. For form submit buttons use the `form` attribute. */
  footer?: ReactNode;
  /** When false, Escape and backdrop clicks do not close (for example while saving). */
  dismissible?: boolean;
  className?: string;
};

/**
 * Modal built on the native <dialog>: focus is trapped, the rest of the page is inert,
 * and focus returns to the opener on close. Content mounts only while open.
 */
function ModalBase({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  dismissible = true,
  className,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !open) return;
    const opener = document.activeElement;
    if (!dialog.open) dialog.showModal();
    dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    return () => {
      dialog.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        if (dismissible) onOpenChange(false);
      }}
      onClose={(event) => {
        // The browser can force-close a modal; keep the parent state in step.
        if (event.target === event.currentTarget && open && !event.currentTarget.open) {
          onOpenChange(false);
        }
      }}
      onMouseDown={(event) => {
        if (dismissible && event.target === event.currentTarget) onOpenChange(false);
      }}
      className={cn(
        "border border-border bg-card p-0 text-foreground shadow-overlay open:flex open:flex-col",
        className,
      )}
    >
      {open ? (
        <>
          <header className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
            <div className="min-w-0">
              <h2 id={titleId} className="text-base font-semibold">
                {title}
              </h2>
              {description ? (
                <p id={descriptionId} className="mt-1 text-sm text-muted-foreground">
                  {description}
                </p>
              ) : null}
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Close"
              disabled={!dismissible}
              onClick={() => onOpenChange(false)}
            >
              <X aria-hidden />
            </Button>
          </header>
          {children ? <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div> : null}
          {footer ? (
            <footer className="flex flex-wrap justify-end gap-2 border-t border-border px-5 py-3">
              {footer}
            </footer>
          ) : null}
        </>
      ) : null}
    </dialog>
  );
}

const dialogSizes = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl" } as const;

export function Dialog({
  size = "md",
  className,
  ...props
}: DialogProps & { size?: keyof typeof dialogSizes }) {
  return (
    <ModalBase
      {...props}
      className={cn(
        "m-auto max-h-[min(90dvh,48rem)] w-[calc(100vw-2rem)] rounded-xl",
        dialogSizes[size],
        className,
      )}
    />
  );
}

const drawerWidths = { sm: "max-w-72", md: "max-w-lg", lg: "max-w-2xl" } as const;

/** Side panel with the same behaviour as Dialog. Used for the customer detail view. */
export function Drawer({
  side = "right",
  size = "md",
  className,
  ...props
}: DialogProps & { side?: "left" | "right"; size?: keyof typeof drawerWidths }) {
  return (
    <ModalBase
      {...props}
      className={cn(
        "my-0 h-dvh max-h-dvh w-full",
        side === "right"
          ? "mr-0 ml-auto border-y-0 border-r-0"
          : "mr-auto ml-0 border-y-0 border-l-0",
        drawerWidths[size],
        className,
      )}
    />
  );
}
