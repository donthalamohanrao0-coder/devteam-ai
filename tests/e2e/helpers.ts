import { expect, type APIRequestContext, type Page } from "@playwright/test";

/** Fails the test on uncaught page errors. */
export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error" && !message.text().startsWith("Failed to load resource")) {
      errors.push(message.text());
    }
  });
  return errors;
}

export async function api<T>(request: APIRequestContext, path: string): Promise<T> {
  const response = await request.get(path);
  expect(response.ok(), path).toBe(true);
  return ((await response.json()) as { data: T }).data;
}

/** `YYYY-MM-DDTHH:mm` a number of days ahead, for datetime-local inputs. */
export function ahead(days: number, time: string): string {
  const day = new Date(Date.now() + days * 86_400_000);
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(day);
  return `${date}T${time}`;
}

export const dialog = (page: Page, name: string | RegExp) => page.getByRole("dialog", { name });
