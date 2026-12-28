import type { StageChangeInput } from "@/lib/validation/lead";
import { readBody } from "@/server/lib/body";
import { ok, route, type IdContext } from "@/server/lib/http";
import { changeStage } from "@/server/services/leads";

export const PATCH = route<IdContext>(async (request, { params }) =>
  ok(await changeStage((await params).id, await readBody<StageChangeInput>(request))),
);
