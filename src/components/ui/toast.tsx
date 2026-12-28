"use client";

import { CircleAlert, CircleCheck, Info, X } from "lucide-react";
import { useEffect, useRef, useSyncExternalStore } from "react";

type ToastKind = "success" | "error" | "info";
type ToastItem = { id: number; kind: ToastKind; title: string; description?: string };

let items: ToastItem[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const empty: ToastItem[] = [];

function emit() {
  listeners.forEach((listener) => listener());
}

function dismiss(id: number) {
  items = items.filter((item) => item.id !== id);
  emit();
}

function push(kind: ToastKind, title: string, description?: string) {
  const id = nextId++;
  items = [...items, { id, kind, title, description }].slice(-4);
  emit();
  window.setTimeout(() => dismiss(id), kind === "error" ? 8000 : 4500);
}

/** Call from anywhere in client code. <Toaster /> is already mounted by AppShell. */
export const toast = {
  success: (title: string, description?: string) => push("success", title, description),
  error: (title: string, description?: string) => push("error", title, description),
  info: (title: string, description?: string) => push("info", title, description),
};

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const icons = {
  success: <CircleCheck aria-hidden className="size-4 text-success" />,
  error: <CircleAlert aria-hidden className="size-4 text-destructive" />,
  info: <Info aria-hidden className="size-4 text-primary" />,
};

export function Toaster() {
  const list = useSyncExternalStore(
    subscribe,
    () => items,
    () => empty,
  );
  const ref = useRef<HTMLDivElement>(null);

  // Re-enter the top layer on each change so toasts sit above open dialogs.
  useEffect(() => {
    const region = ref.current;
    if (!region?.showPopover) return;
    const isOpen = region.matches(":popover-open");
    if (isOpen && !document.querySelector("dialog[open]")) return;
    if (isOpen) region.hidePopover();
    region.showPopover();
  }, [list]);

  return (
    <div
      ref={ref}
      popover="manual"
      className="pointer-events-none fixed inset-auto right-4 bottom-4 m-0 w-[min(22rem,calc(100vw-2rem))] overflow-visible border-0 bg-transparent p-0"
    >
      <div role="status" aria-live="polite" className="flex flex-col gap-2">
        {list.map((item) => (
          <div
            key={item.id}
            className="pointer-events-auto flex animate-in items-start gap-3 rounded-lg border border-border bg-card p-3 text-foreground shadow-overlay fade-in slide-in-from-bottom-2"
          >
            <span className="mt-0.5">{icons[item.kind]}</span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{item.title}</p>
              {item.description ? (
                <p className="mt-0.5 text-xs text-muted-foreground">{item.description}</p>
              ) : null}
            </div>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => dismiss(item.id)}
              className="rounded p-0.5 text-muted-foreground hover:text-foreground"
            >
              <X aria-hidden className="size-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
