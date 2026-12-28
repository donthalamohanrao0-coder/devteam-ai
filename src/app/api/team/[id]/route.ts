import type { SalespersonUpdateInput } from "@/lib/validation/admin";
import { readBody } from "@/server/lib/body";
import { ok, route, type IdContext } from "@/server/lib/http";
import { getSalesperson, updateSalesperson } from "@/server/services/team";

export const dynamic = "force-dynamic";

export const GET = route<IdContext>(async (_request, { params }) =>
  ok(await getSalesperson((await params).id)),
);

export const PATCH = route<IdContext>(async (request, { params }) =>
  ok(await updateSalesperson((await params).id, await readBody<SalespersonUpdateInput>(request))),
);
