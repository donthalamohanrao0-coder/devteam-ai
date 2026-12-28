import type { LeadUpdateInput } from "@/lib/validation/lead";
import { readBody } from "@/server/lib/body";
import { ok, route, type IdContext } from "@/server/lib/http";
import { getLeadDetail, updateLead } from "@/server/services/leads";

export const dynamic = "force-dynamic";

export const GET = route<IdContext>(async (_request, { params }) =>
  ok(await getLeadDetail((await params).id)),
);

export const PATCH = route<IdContext>(async (request, { params }) =>
  ok(await updateLead((await params).id, await readBody<LeadUpdateInput>(request))),
);
