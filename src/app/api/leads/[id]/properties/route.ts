import { propertyLinkSchema } from "@/lib/validation/lead";
import { created, parseBody, route, type IdContext } from "@/server/lib/http";
import { linkProperty } from "@/server/services/leads";

export const POST = route<IdContext>(async (request, { params }) => {
  const { propertyId } = await parseBody(request, propertyLinkSchema);
  return created(await linkProperty((await params).id, propertyId));
});
