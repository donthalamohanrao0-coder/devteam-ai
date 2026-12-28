import { expect, test } from "@playwright/test";
import { watchErrors } from "./helpers";

const ROUTES = [
  "/",
  "/leads",
  "/pipeline",
  "/properties",
  "/follow-ups",
  "/site-visits",
  "/team",
  "/reports",
  "/settings",
];

for (const width of [1440, 1024, 768, 390]) {
  test(`no page-level horizontal scroll at ${width}px (scenario 18)`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width, height: 900 });
    const overflowing: string[] = [];
    for (const route of ROUTES) {
      await page.goto(route);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByRole("status", { name: "Loading" })).toHaveCount(0);
      const extra = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      if (extra > 1) overflowing.push(`${route} by ${extra}px`);
      await page.screenshot({
        path: `test-results/responsive/${width}${route === "/" ? "/overview" : route}.png`,
      });
    }
    expect(overflowing).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test("shows empty states for searches with no match (scenario 19)", async ({ page }) => {
  await page.goto("/leads?q=qqqqqq");
  await expect(page.getByText("No leads match these filters")).toBeVisible();
  await page.goto("/properties?q=qqqqqq");
  await expect(page.getByText("No properties match")).toBeVisible();
  await page.goto("/pipeline?q=qqqqqq");
  await expect(page.getByText("No leads", { exact: true })).toHaveCount(7);
});

test("shows an error with retry, then recovers (AC-23)", async ({ page }) => {
  let fail = true;
  await page.route("**/api/leads?**", async (route) => {
    if (!fail) return route.continue();
    await route.fulfill({
      status: 500,
      json: {
        success: false,
        error: { code: "INTERNAL_ERROR", message: "Forced failure", fields: {} },
      },
    });
  });
  await page.goto("/leads");
  // Next.js adds its own empty role=alert announcer, so filter by text.
  const alert = page.getByRole("alert").filter({ hasText: "Forced failure" });
  await expect(alert).toBeVisible();
  fail = false;
  await alert.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("table")).toBeVisible();
});

test("a dialog traps focus and Escape returns it (AC-24)", async ({ page }) => {
  await page.goto("/team");
  const trigger = page.getByRole("button", { name: "Add salesperson" });
  await trigger.focus();
  await page.keyboard.press("Enter");
  const form = page.getByRole("dialog", { name: "Add salesperson" });
  await expect(form).toBeVisible();
  for (let i = 0; i < 12; i += 1) {
    await page.keyboard.press("Tab");
    const outside = await page.evaluate(() => {
      const active = document.activeElement;
      return Boolean(active && active !== document.body && !active.closest("dialog,[role=dialog]"));
    });
    expect(outside).toBe(false);
  }
  await page.keyboard.press("Escape");
  await expect(form).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("site visit calendar with closed visits fits 768px", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 900 });
  await page.goto("/site-visits");
  await expect(page.getByRole("button", { name: "Today" })).toBeVisible();
  await expect(page.getByRole("status", { name: "Loading" })).toHaveCount(0);
  const size = async () =>
    page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      inner: window.innerWidth,
      main: document.querySelector("main")!.scrollWidth - document.querySelector("main")!.clientWidth,
      struck: [...document.querySelectorAll("main *")].filter(
        (node) => getComputedStyle(node).textDecorationLine === "line-through",
      ).length,
    }));
  // The previous month always holds completed or cancelled visits in the seed.
  for (const move of ["current", "previous"]) {
    if (move === "previous") await page.getByRole("button", { name: /previous/i }).click();
    await page.waitForLoadState("networkidle");
    const result = await size();
    console.log(`calendar ${move} month at 768px:`, JSON.stringify(result));
    expect(result.scroll).toBeLessThanOrEqual(result.inner);
    expect(result.main).toBeLessThanOrEqual(1);
  }
});

test("every sortable Leads column header keeps the list working (AC-06)", async ({ page }) => {
  await page.goto("/leads");
  const table = page.getByRole("table");
  await expect(table).toBeVisible();
  // The API does not sort by stage, so that header must not offer it (BUG-003).
  await expect(table.getByRole("columnheader", { name: "Stage" })).toBeVisible();
  await expect(table.getByRole("button", { name: "Stage" })).toHaveCount(0);
  for (const column of ["Customer", "Budget", "Created"]) {
    const response = page.waitForResponse((r) => /\/api\/leads\?.*sort=/.test(r.url()));
    await table.getByRole("button", { name: column }).click();
    const result = await response;
    expect(result.status(), `${column}: ${new URL(result.url()).search}`).toBe(200);
    await expect(table.getByRole("row").nth(1)).toBeVisible();
  }
});
