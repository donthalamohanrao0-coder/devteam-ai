import { execFileSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import { watchErrors } from "./helpers";

// Runs last (file order, one worker): it empties the disposable E2E database.
test("every page copes with an empty database (AC-23, AC-28)", async ({ page }) => {
  execFileSync("npx", ["tsx", "tests/helpers/empty-e2e.ts"], { stdio: "inherit" });
  const errors = watchErrors(page);
  const expected: [string, string | RegExp][] = [
    ["/leads", "No leads yet"],
    ["/properties", "No properties yet"],
    ["/pipeline", "No leads"],
    ["/follow-ups?view=upcoming", /no /i],
    ["/site-visits?view=upcoming", /no /i],
    ["/team", "No salespeople yet"],
    ["/reports?type=deal-value", "No data for this period"],
    ["/", "No closed deals in this period"],
  ];
  for (const [route, text] of expected) {
    await page.goto(route);
    await expect(page.getByRole("main").getByText(text).first(), route).toBeVisible();
  }
  const total = page.getByRole("main").getByRole("link", { name: /^Total leads/ });
  await expect(total).toContainText("0");
  await expect(page.getByRole("main")).toContainText("—");
  await page.goto("/settings");
  await expect(page.getByLabel("Agency name")).toBeVisible();
  expect(errors).toEqual([]);
});
