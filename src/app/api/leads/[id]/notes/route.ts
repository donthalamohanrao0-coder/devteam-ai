import { readBody } from "@/server/lib/body";
import { created, route, type IdContext } from "@/server/lib/http";
import { addNote } from "@/server/services/leads";

export const POST = route<IdContext>(async (request, { params }) =>
  created(await addNote((await params).id, await readBody(request))),
);
