import { pipelineQuerySchema } from "@/lib/validation/admin";
import { ok, parseQuery, route } from "@/server/lib/http";
import { getPipeline } from "@/server/services/pipeline";

export const dynamic = "force-dynamic";

export const GET = route(async (request) =>
  ok(await getPipeline(parseQuery(request, pipelineQuerySchema))),
);
