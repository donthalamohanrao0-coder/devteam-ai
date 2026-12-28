import { teamListQuerySchema, type SalespersonCreateInput } from "@/lib/validation/admin";
import { readBody } from "@/server/lib/body";
import { created, ok, parseQuery, route } from "@/server/lib/http";
import { createSalesperson, listTeam } from "@/server/services/team";

export const dynamic = "force-dynamic";

export const GET = route(async (request) =>
  ok(await listTeam(parseQuery(request, teamListQuerySchema).active)),
);

export const POST = route(async (request) =>
  created(await createSalesperson(await readBody<SalespersonCreateInput>(request))),
);
