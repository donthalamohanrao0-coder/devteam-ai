"use client";

import {
  createContext,
  useContext,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type MenuContextValue = {
  id: string;
  open: boolean;
  setOpen: (open: boolean) => void;
  triggerRef: RefObject<HTMLButtonElement | null>;
};

const MenuContext = createContext<MenuContextValue | null>(null);

function useMenu() {
  const context = useContext(MenuContext);
  if (!context) throw new Error("DropdownMenu parts must be inside <DropdownMenu>");
  return context;
}

export function DropdownMenu({ children }: { children: ReactNode }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  return (
    <MenuContext.Provider value={{ id, open, setOpen, triggerRef }}>
      {children}
    </MenuContext.Provider>
  );
}

export function DropdownMenuTrigger({ children, ...props }: ButtonProps) {
  const { id, open, triggerRef } = useMenu();
  return (
    <Button
      variant="secondary"
      {...props}
      ref={triggerRef}
      popoverTarget={id}
      aria-haspopup="menu"
      aria-expanded={open}
      // Keep draggable parents (Kanban cards) from starting a drag.
      onPointerDown={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
    >
      {children}
    </Button>
  );
}

function enabledItems(container: HTMLElement) {
  return Array.from(container.querySelectorAll<HTMLElement>('[role^="menuitem"]:not([disabled])'));
}

/** Rendered in the browser top layer, so it is never clipped by scroll containers. */
export function DropdownMenuContent({
  children,
  align = "end",
  className,
  label,
}: {
  children: ReactNode;
  align?: "start" | "end";
  className?: string;
  label?: string;
}) {
  const { id, open, setOpen, triggerRef } = useMenu();
  const ref = useRef<HTMLDivElement>(null);

  function place() {
    const menu = ref.current;
    const trigger = triggerRef.current;
    if (!menu || !trigger) return;
    const rect = trigger.getBoundingClientRect();
    const width = menu.offsetWidth;
    const height = menu.offsetHeight;
    const wanted = align === "end" ? rect.right - width : rect.left;
    const left = Math.max(8, Math.min(wanted, window.innerWidth - width - 8));
    const below = rect.bottom + 4;
    const top =
      below + height > window.innerHeight - 8 ? Math.max(8, rect.top - height - 4) : below;
    menu.style.left = `${left}px`;
    menu.style.top = `${top}px`;
    menu.style.opacity = "1";
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    event.stopPropagation();
    const menu = ref.current;
    if (!menu) return;
    if (event.key === "Tab") {
      menu.hidePopover();
      triggerRef.current?.focus();
      return;
    }
    const items = enabledItems(menu);
    const current = items.indexOf(document.activeElement as HTMLElement);
    let next: number | null = null;
    if (event.key === "ArrowDown") next = (current + 1) % items.length;
    if (event.key === "ArrowUp") next = (current - 1 + items.length) % items.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = items.length - 1;
    if (next === null) return;
    event.preventDefault();
    items[next]?.focus();
  }

  return (
    <div
      ref={ref}
      id={id}
      popover="auto"
      role="menu"
      aria-label={label}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      onClick={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
      onBeforeToggle={(event) => {
        if (event.newState === "open" && ref.current) ref.current.style.opacity = "0";
      }}
      onToggle={(event) => {
        const isOpen = event.newState === "open";
        setOpen(isOpen);
        if (!isOpen || !ref.current) return;
        place();
        enabledItems(ref.current)[0]?.focus();
      }}
      className={cn(
        "fixed inset-auto m-0 max-h-80 min-w-44 overflow-y-auto rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-overlay",
        className,
      )}
      data-state={open ? "open" : "closed"}
    >
      {children}
    </div>
  );
}

export function DropdownMenuItem({
  className,
  onSelect,
  destructive = false,
  children,
  ...props
}: Omit<ComponentProps<"button">, "onSelect"> & {
  onSelect?: () => void;
  destructive?: boolean;
}) {
  const { id, triggerRef } = useMenu();
  return (
    <button
      type="button"
      role="menuitem"
      tabIndex={-1}
      {...props}
      onClick={() => {
        document.getElementById(id)?.hidePopover();
        triggerRef.current?.focus();
        onSelect?.();
      }}
      className={cn(
        "flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sm outline-none hover:bg-secondary focus-visible:bg-secondary disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4",
        destructive && "text-destructive-text",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function DropdownMenuLabel({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      role="presentation"
      className={cn("px-2.5 py-1.5 text-xs font-medium text-muted-foreground", className)}
      {...props}
    />
  );
}

export function DropdownMenuSeparator() {
  return <div role="separator" className="my-1 h-px bg-border" />;
}
