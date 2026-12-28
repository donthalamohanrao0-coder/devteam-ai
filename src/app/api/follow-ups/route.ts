import { followUpListQuerySchema, type FollowUpCreateInput } from "@/lib/validation/schedule";
import { readBody } from "@/server/lib/body";
import { created, paged, parseQuery, route } from "@/server/lib/http";
import { createFollowUp, listFollowUps } from "@/server/services/follow-ups";

export const dynamic = "force-dynamic";

export const GET = route(async (request) =>
  paged(await listFollowUps(parseQuery(request, followUpListQuerySchema))),
);

export const POST = route(async (request) =>
  created(await createFollowUp(await readBody<FollowUpCreateInput>(request))),
);
