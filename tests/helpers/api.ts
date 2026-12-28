/** Calls a route handler the way Next would, and returns status plus parsed body. */
export async function call(
  handler: (request: Request, context: never) => Promise<Response>,
  options: { path?: string; method?: string; body?: unknown; params?: Record<string, string> } = {},
) {
  const { path = "/", method = "GET", body, params = {} } = options;
  const request = new Request(`http://test.local${path}`, {
    method,
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
    headers: { "content-type": "application/json" },
  });
  const response = await handler(request, { params: Promise.resolve(params) } as never);
  const text = await response.text();
  const csv = response.headers.get("content-type")?.startsWith("text/csv") ?? false;
  return {
    status: response.status,
    text,
    // Response bodies are asserted field by field in the tests.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    json: (csv ? undefined : JSON.parse(text)) as any,
  };
}
