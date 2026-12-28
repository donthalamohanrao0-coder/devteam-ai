import {
  BarChart3,
  Building2,
  CalendarCheck,
  Columns3,
  LayoutDashboard,
  ListChecks,
  Settings,
  UserRound,
  Users,
} from "lucide-react";

export const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/leads", label: "Leads", icon: Users },
  { href: "/pipeline", label: "Pipeline", icon: Columns3 },
  { href: "/properties", label: "Properties", icon: Building2 },
  { href: "/follow-ups", label: "Follow-ups", icon: ListChecks },
  { href: "/site-visits", label: "Site Visits", icon: CalendarCheck },
  { href: "/team", label: "Team", icon: UserRound },
  { href: "/reports", label: "Reports", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;
