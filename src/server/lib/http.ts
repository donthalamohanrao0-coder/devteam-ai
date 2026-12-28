import { z } from "zod";
import { INVALID_PHONE_MESSAGE } from "@/lib/validation/phone";
import type { PageMeta } from "@/types/api";
import { readBody } from "./body";
import { AppError, invalid } from "./errors";

export function ok<T>(data: T, meta: object = {}, status = 200): Response {
  return Response.json({ success: true, data, meta }, { status });
}

export const created = <T>(data: T) => ok(data, {}, 201);

export const paged = <T>(result: { items: T[]; meta: PageMeta }) => ok(result.items, result.meta);

export function fail(error: AppError): Response {
  return Response.json(
    {
      success: false,
      error: { code: error.code, message: error.message, fields: error.fields },
      ...(error.meta ? { meta: error.meta } : {}),
    },
    { status: error.status },
  );
}

export function fromZodError(error: z.ZodError): AppError {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    if (issue.code === "unrecognized_keys") {
      for (const key of issue.keys) fields[[...issue.path, key].join(".")] = "Unknown field";
    } else {
      fields[issue.path.join(".")] ??= issue.message;
    }
  }
  const onlyPhone = error.issues.every(
    (issue) => issue.code === "custom" && issue.params?.["code"] === "INVALID_PHONE",
  );
  return onlyPhone ? new AppError("INVALID_PHONE", INVALID_PHONE_MESSAGE, fields) : invalid(fields);
}

export function parse<T extends z.ZodType>(schema: T, value: unknown): z.output<T> {
  const result = schema.safeParse(value);
  if (!result.success) throw fromZodError(result.error);
  return result.data;
}

export async function parseBody<T extends z.ZodType>(
  request: Request,
  schema: T,
): Promise<z.output<T>> {
  return parse(schema, await readBody(request));
}

/** Empty values are ignored; repeated keys become arrays. */
export function parseQuery<T extends z.ZodType>(request: Request, schema: T): z.output<T> {
  const query: Record<string, string | string[]> = {};
  for (const [key, value] of new URL(request.url).searchParams) {
    if (value === "") continue;
    const previous = query[key];
    query[key] = previous === undefined ? value : [previous, value].flat();
  }
  return parse(schema, query);
}

/** Wraps a route handler so every failure uses the error envelope, without stack traces. */
export function route<Context = unknown>(
  handler: (request: Request, context: Context) => Promise<Response>,
) {
  return async (request: Request, context: Context): Promise<Response> => {
    try {
      return await handler(request, context);
    } catch (error) {
      if (error instanceof AppError) return fail(error);
      console.error(error);
      return fail(new AppError("INTERNAL_ERROR", "Something went wrong. Please try again."));
    }
  };
}

export type IdContext = { params: Promise<{ id: string }> };

export function pageMeta(page: number, pageSize: number, total: number): PageMeta {
  return { page, pageSize, total, totalPages: Math.ceil(total / pageSize) };
}
