"use client";

import { ChevronRight, Menu, PanelLeftClose, PanelLeftOpen, Plus, Search } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { LogoMark } from "@/components/shared/logo";
import { NAV_ITEMS } from "@/components/shared/nav-items";
import { Avatar } from "@/components/ui/avatar";
import { Button, buttonVariants } from "@/components/ui/button";
import { Drawer } from "@/components/ui/dialog";
import { controlClasses } from "@/components/ui/input";
import { Toaster } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

type SidebarPreference = "auto" | "collapsed" | "expanded";

const STORAGE_KEY = "urbannest.sidebar";
const preferenceListeners = new Set<() => void>();
let memoryPreference: SidebarPreference = "auto";

function readPreference(): SidebarPreference {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "collapsed" || stored === "expanded") return stored;
  } catch {
    // Storage can be blocked; fall back to the in-memory value.
  }
  return memoryPreference;
}

function writePreference(value: SidebarPreference) {
  memoryPreference = value;
  try {
    window.localStorage.setItem(STORAGE_KEY, value);
  } catch {
    // Ignore: the choice still applies for this page view.
  }
  preferenceListeners.forEach((listener) => listener());
}

function subscribePreference(listener: () => void) {
  preferenceListeners.add(listener);
  return () => {
    preferenceListeners.delete(listener);
  };
}

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

/** `labelClass` controls when text is visible: the rail shows icons only. */
function NavList({ labelClass, onNavigate }: { labelClass: string; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main">
      <ul className="flex flex-col gap-0.5 p-3">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                title={label}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-9 items-center gap-3 rounded-lg px-2.5 text-sm font-medium text-[#475467] hover:bg-secondary hover:text-foreground",
                  active && "bg-accent text-accent-foreground hover:bg-accent",
                )}
              >
                <Icon aria-hidden className="size-4.5 shrink-0" />
                <span className={labelClass}>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function Brand({ labelClass }: { labelClass: string }) {
  return (
    <Link href="/" className="flex h-14 items-center gap-2.5 px-4" aria-label="UrbanNest CRM home">
      <LogoMark />
      <span className={cn("leading-tight", labelClass)}>
        <span className="block text-sm font-semibold text-navy">UrbanNest</span>
        <span className="block text-xs text-muted-foreground">Sales CRM</span>
      </span>
    </Link>
  );
}

function Breadcrumbs() {
  const pathname = usePathname();
  const [section, ...rest] = pathname.split("/").filter(Boolean);
  const root = NAV_ITEMS.find((item) => item.href === (section ? `/${section}` : "/"));
  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex items-center gap-1.5 text-sm">
        <li className="hidden text-muted-foreground sm:block">UrbanNest</li>
        <li aria-hidden className="hidden text-muted-foreground sm:block">
          <ChevronRight className="size-3.5" />
        </li>
        <li className="truncate font-medium">
          {rest.length && root ? (
            <Link href={root.href} className="text-muted-foreground hover:text-foreground">
              {root.label}
            </Link>
          ) : (
            <span aria-current="page">{root?.label ?? "Page"}</span>
          )}
        </li>
        {rest.length ? (
          <>
            <li aria-hidden className="text-muted-foreground">
              <ChevronRight className="size-3.5" />
            </li>
            <li aria-current="page" className="truncate font-medium">
              Details
            </li>
          </>
        ) : null}
      </ol>
    </nav>
  );
}

function GlobalSearch() {
  const router = useRouter();
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = String(new FormData(event.currentTarget).get("q") ?? "").trim();
    router.push(query ? `/leads?q=${encodeURIComponent(query)}` : "/leads");
  }
  return (
    <form role="search" onSubmit={onSubmit} className="relative hidden w-72 md:block">
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <input
        type="search"
        name="q"
        aria-label="Search leads"
        placeholder="Search leads by name or phone"
        className={cn(controlClasses, "h-9 pl-9")}
      />
    </form>
  );
}

export function AppShell({
  children,
  profileName = "Sales Desk",
  profileRole = "UrbanNest Properties",
}: {
  children: ReactNode;
  /** Cosmetic only: there is no authentication. */
  profileName?: string;
  profileRole?: string;
}) {
  const pathname = usePathname();
  const preference = useSyncExternalStore(
    subscribePreference,
    readPreference,
    () => "auto" as const,
  );
  const [menuPath, setMenuPath] = useState<string | null>(null);
  // The drawer closes by itself after navigation.
  const menuOpen = menuPath === pathname;

  const railWidth = { auto: "w-16 xl:w-60", collapsed: "w-16", expanded: "w-60" }[preference];
  const labelClass = { auto: "sr-only xl:not-sr-only", collapsed: "sr-only", expanded: "" }[
    preference
  ];
  const contentOffset = { auto: "md:pl-16 xl:pl-60", collapsed: "md:pl-16", expanded: "md:pl-60" }[
    preference
  ];

  function toggleSidebar() {
    const wide = window.matchMedia("(min-width: 1280px)").matches;
    const collapsed = preference === "collapsed" || (preference === "auto" && !wide);
    writePreference(collapsed ? "expanded" : "collapsed");
  }

  return (
    <div className="min-h-dvh">
      <a
        href="#main-content"
        className="sr-only z-50 rounded-lg bg-primary px-3 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-30 hidden flex-col overflow-hidden border-r border-border bg-sidebar md:flex",
          railWidth,
        )}
      >
        <Brand labelClass={labelClass} />
        <div className="min-h-0 flex-1 overflow-y-auto">
          <NavList labelClass={labelClass} />
        </div>
        <div className="border-t border-border p-3">
          <Button
            variant="ghost"
            className="w-full justify-start px-2.5 text-muted-foreground"
            onClick={toggleSidebar}
          >
            {preference === "collapsed" ? (
              <PanelLeftOpen aria-hidden />
            ) : preference === "expanded" ? (
              <PanelLeftClose aria-hidden />
            ) : (
              <>
                <PanelLeftOpen aria-hidden className="xl:hidden" />
                <PanelLeftClose aria-hidden className="hidden xl:block" />
              </>
            )}
            <span className={labelClass}>Toggle sidebar</span>
          </Button>
        </div>
      </aside>

      <Drawer
        side="left"
        size="sm"
        open={menuOpen}
        onOpenChange={(open) => setMenuPath(open ? pathname : null)}
        title="UrbanNest CRM"
      >
        <div className="-m-5">
          <NavList labelClass="" onNavigate={() => setMenuPath(null)} />
        </div>
      </Drawer>

      <div className={cn("flex min-h-dvh flex-col", contentOffset)}>
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-card px-4 lg:px-6">
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label="Open navigation"
            onClick={() => setMenuPath(pathname)}
          >
            <Menu aria-hidden />
          </Button>
          <Breadcrumbs />
          <div className="ml-auto flex items-center gap-3">
            <GlobalSearch />
            <Link href="/leads?new=1" className={buttonVariants({ size: "md" })}>
              <Plus aria-hidden />
              <span className="sr-only sm:not-sr-only">Add lead</span>
            </Link>
            <div className="hidden items-center gap-2 border-l border-border pl-3 lg:flex">
              <Avatar name={profileName} />
              <span className="leading-tight">
                <span className="block text-xs font-medium">{profileName}</span>
                <span className="block text-xs text-muted-foreground">{profileRole}</span>
              </span>
            </div>
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 p-4 outline-none lg:p-6">
          {children}
        </main>

        <footer className="border-t border-border px-4 py-3 text-xs text-muted-foreground lg:px-6">
          Built with Claude Code | Build with Mohan
        </footer>
      </div>
      <Toaster />
    </div>
  );
}
