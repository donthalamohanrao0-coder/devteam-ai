import { ok, route } from "@/server/lib/http";
import { unlinkProperty } from "@/server/services/leads";

type Context = { params: Promise<{ id: string; propertyId: string }> };

export const DELETE = route<Context>(async (_request, { params }) => {
  const { id, propertyId } = await params;
  await unlinkProperty(id, propertyId);
  return ok({});
});
