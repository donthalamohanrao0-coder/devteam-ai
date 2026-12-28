import { activityQuerySchema } from "@/lib/validation/lead";
import { paged, parseQuery, route, type IdContext } from "@/server/lib/http";
import { listActivities } from "@/server/services/leads";

export const dynamic = "force-dynamic";

export const GET = route<IdContext>(async (request, { params }) => {
  const { page, pageSize } = parseQuery(request, activityQuerySchema);
  return paged(await listActivities((await params).id, page, pageSize));
});
