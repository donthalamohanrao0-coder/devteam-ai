import { leadListQuerySchema } from "@/lib/validation/lead";
import { csvResponse } from "@/server/lib/csv";
import { parseQuery, route } from "@/server/lib/http";
import { exportLeadsCsv } from "@/server/services/leads";

export const dynamic = "force-dynamic";

export const GET = route(async (request) =>
  csvResponse("leads.csv", await exportLeadsCsv(parseQuery(request, leadListQuerySchema))),
);
