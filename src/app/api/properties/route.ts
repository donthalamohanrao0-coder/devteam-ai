import { propertyListQuerySchema, type PropertyCreateInput } from "@/lib/validation/property";
import { readBody } from "@/server/lib/body";
import { created, paged, parseQuery, route } from "@/server/lib/http";
import { createProperty, listProperties } from "@/server/services/properties";

export const dynamic = "force-dynamic";

export const GET = route(async (request) =>
  paged(await listProperties(parseQuery(request, propertyListQuerySchema))),
);

export const POST = route(async (request) =>
  created(await createProperty(await readBody<PropertyCreateInput>(request))),
);
