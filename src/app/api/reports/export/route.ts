import { reportQuerySchema } from "@/lib/validation/admin";
import { csvResponse } from "@/server/lib/csv";
import { parseQuery, route } from "@/server/lib/http";
import { getReport, reportToCsv } from "@/server/services/reports";

export const dynamic = "force-dynamic";

export const GET = route(async (request) => {
  const report = await getReport(parseQuery(request, reportQuerySchema));
  const { type, range } = report;
  return csvResponse(`${type}-${range.from}-to-${range.to}.csv`, reportToCsv(report));
});
