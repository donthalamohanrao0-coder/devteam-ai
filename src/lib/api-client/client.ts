/** Fetch wrapper for the response envelope in agency/contracts/api-contract.md. */
export type PageMeta = { page: number; pageSize: number; total: number; totalPages: number };

export class ApiError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly status: number,
    readonly fields: Record<string, string> = {},
    readonly meta: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type Envelope<T> =
  | { success: true; data: T; meta?: Record<string, unknown> }
  | {
      success: false;
      error: { code: string; message: string; fields?: Record<string, string> };
      meta?: Record<string, unknown>;
    };

export type QueryValue = string | number | boolean | null | undefined | readonly string[];
export type Query = Record<string, QueryValue>;

/** Build a URL, skipping empty values and repeating array keys. */
export function withQuery(path: string, query: Query = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") continue;
    if (typeof value === "object") value.forEach((item) => params.append(key, item));
    else params.set(key, String(value));
  }
  const search = params.toString();
  return search ? `${path}?${search}` : path;
}

export async function request<T>(url: string, init?: RequestInit) {
  let response: Response;
  try {
    response = await fetch(url, { cache: "no-store", ...init });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError("Could not reach the server. Check that it is running.", "NETWORK", 0);
  }
  const body = (await response.json().catch(() => null)) as Envelope<T> | null;
  if (!body) {
    throw new ApiError("The server sent an unreadable response.", "BAD_RESPONSE", response.status);
  }
  if (!body.success) {
    throw new ApiError(
      body.error.message,
      body.error.code,
      response.status,
      body.error.fields,
      body.meta,
    );
  }
  return { data: body.data, meta: body.meta ?? {} };
}

type Listener = () => void;
const listeners = new Set<Listener>();
let dataVersion = 0;

/** Bumped after every successful write so mounted queries refetch. */
export const dataStore = {
  getVersion: () => dataVersion,
  subscribe(listener: Listener) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  invalidate() {
    dataVersion += 1;
    listeners.forEach((listener) => listener());
  },
};

async function send<T>(method: "POST" | "PATCH" | "DELETE", url: string, body?: unknown) {
  const { data } = await request<T>(url, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  dataStore.invalidate();
  return data;
}

export const api = {
  post: <T>(url: string, body?: unknown) => send<T>("POST", url, body),
  patch: <T>(url: string, body?: unknown) => send<T>("PATCH", url, body),
  delete: <T>(url: string) => send<T>("DELETE", url),
};
