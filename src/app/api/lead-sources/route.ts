import type { LeadSourceCreateInput } from "@/lib/validation/admin";
import { readBody } from "@/server/lib/body";
import { created, ok, route } from "@/server/lib/http";
import { createLeadSource, listLeadSources } from "@/server/services/settings";

export const dynamic = "force-dynamic";

export const GET = route(async () => ok(await listLeadSources()));

export const POST = route(async (request) =>
  created(await createLeadSource(await readBody<LeadSourceCreateInput>(request))),
);
