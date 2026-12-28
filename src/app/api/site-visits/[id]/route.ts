import type { SiteVisitActionInput } from "@/lib/validation/schedule";
import { readBody } from "@/server/lib/body";
import { ok, route, type IdContext } from "@/server/lib/http";
import { actOnSiteVisit } from "@/server/services/site-visits";

export const PATCH = route<IdContext>(async (request, { params }) =>
  ok(await actOnSiteVisit((await params).id, await readBody<SiteVisitActionInput>(request))),
);
