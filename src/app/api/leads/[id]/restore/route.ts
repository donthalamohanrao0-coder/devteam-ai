import { ok, route, type IdContext } from "@/server/lib/http";
import { setLeadArchived } from "@/server/services/leads";

export const POST = route<IdContext>(async (_request, { params }) =>
  ok(await setLeadArchived((await params).id, false)),
);
