import type { LeadSourceUpdateInput } from "@/lib/validation/admin";
import { readBody } from "@/server/lib/body";
import { ok, route, type IdContext } from "@/server/lib/http";
import { updateLeadSource } from "@/server/services/settings";

export const PATCH = route<IdContext>(async (request, { params }) =>
  ok(await updateLeadSource((await params).id, await readBody<LeadSourceUpdateInput>(request))),
);
