import { invalid } from "./errors";

/** The JSON body, unvalidated: every service parses it against its Zod schema. */
export async function readBody<T>(request: Request): Promise<T> {
  try {
    return (await request.json()) as T;
  } catch {
    throw invalid({}, "The request body must be valid JSON.");
  }
}
