import { siteVisitListQuerySchema, type SiteVisitCreateInput } from "@/lib/validation/schedule";
import { readBody } from "@/server/lib/body";
import { created, paged, parseQuery, route } from "@/server/lib/http";
import { createSiteVisit, listSiteVisits } from "@/server/services/site-visits";

export const dynamic = "force-dynamic";

export const GET = route(async (request) =>
  paged(await listSiteVisits(parseQuery(request, siteVisitListQuerySchema))),
);

export const POST = route(async (request) =>
  created(await createSiteVisit(await readBody<SiteVisitCreateInput>(request))),
);
