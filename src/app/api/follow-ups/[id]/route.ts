import type { FollowUpActionInput } from "@/lib/validation/schedule";
import { readBody } from "@/server/lib/body";
import { ok, route, type IdContext } from "@/server/lib/http";
import { actOnFollowUp } from "@/server/services/follow-ups";

export const PATCH = route<IdContext>(async (request, { params }) =>
  ok(await actOnFollowUp((await params).id, await readBody<FollowUpActionInput>(request))),
);
