import type { PropertyUpdateInput } from "@/lib/validation/property";
import { readBody } from "@/server/lib/body";
import { ok, route, type IdContext } from "@/server/lib/http";
import { getProperty, updateProperty } from "@/server/services/properties";

export const dynamic = "force-dynamic";

export const GET = route<IdContext>(async (_request, { params }) =>
  ok(await getProperty((await params).id)),
);

export const PATCH = route<IdContext>(async (request, { params }) =>
  ok(await updateProperty((await params).id, await readBody<PropertyUpdateInput>(request))),
);
