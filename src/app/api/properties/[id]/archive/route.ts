import { ok, route, type IdContext } from "@/server/lib/http";
import { archiveProperty } from "@/server/services/properties";

export const POST = route<IdContext>(async (_request, { params }) =>
  ok(await archiveProperty((await params).id)),
);
