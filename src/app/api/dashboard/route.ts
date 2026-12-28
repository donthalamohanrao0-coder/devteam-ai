import { dashboardQuerySchema } from "@/lib/validation/admin";
import { ok, parseQuery, route } from "@/server/lib/http";
import { getDashboard } from "@/server/services/dashboard";

export const dynamic = "force-dynamic";

export const GET = route(async (request) =>
  ok(await getDashboard(parseQuery(request, dashboardQuerySchema))),
);
