import { leadListQuerySchema, type LeadCreateInput } from "@/lib/validation/lead";
import { created, paged, parseQuery, route } from "@/server/lib/http";
import { readBody } from "@/server/lib/body";
import { createLead, listLeads } from "@/server/services/leads";

export const dynamic = "force-dynamic";

export const GET = route(async (request) =>
  paged(await listLeads(parseQuery(request, leadListQuerySchema))),
);

export const POST = route(async (request) =>
  created(await createLead(await readBody<LeadCreateInput>(request))),
);
