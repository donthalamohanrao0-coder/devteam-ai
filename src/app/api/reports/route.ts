import { reportQuerySchema } from "@/lib/validation/admin";
import { ok, parseQuery, route } from "@/server/lib/http";
import { getReport } from "@/server/services/reports";

export const dynamic = "force-dynamic";

export const GET = route(async (request) =>
  ok(await getReport(parseQuery(request, reportQuerySchema))),
);
