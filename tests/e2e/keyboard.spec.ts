import { expect, test, type Locator, type Page } from "@playwright/test";
import { ahead, api, dialog } from "./helpers";

/** Presses Tab until the target has focus, checking the focus indicator is visible. */
async function tabTo(page: Page, target: Locator) {
  await expect(target).toBeVisible();
  for (let i = 0; i < 80; i += 1) {
    if (await target.evaluate((node) => node === document.activeElement)) {
      const visible = await target.evaluate((node) => {
        const style = getComputedStyle(node);
        return style.outlineStyle !== "none" || style.boxShadow !== "none";
      });
      expect(visible, "focus indicator").toBe(true);
      return;
    }
    await page.keyboard.press("Tab");
  }
  throw new Error(`Tab never reached ${target.toString()}`);
}

async function typeInto(page: Page, target: Locator, text: string) {
  await tabTo(page, target);
  await page.keyboard.type(text);
}

// The mouse is never used in this file (AC-24).
test.describe.configure({ mode: "serial" });

const NAME = "Keyboard Testcase";

test("adds a lead with the keyboard only", async ({ page }) => {
  await page.goto("/leads");
  await tabTo(page, page.getByRole("banner").getByRole("link", { name: "Add lead" }));
  await page.keyboard.press("Enter");
  const form = dialog(page, "Add lead");
  await expect(form.getByLabel("Full name")).toBeFocused();
  await page.keyboard.type(NAME);
  await typeInto(page, form.getByLabel("Phone"), "98480 22222");
  const type = form.getByLabel("Preferred property type");
  await typeInto(page, type, "Villa");
  await expect(type).toHaveValue("VILLA");
  const source = form.getByLabel("Lead source");
  await typeInto(page, source, "Referral");
  await expect(source.locator("option:checked")).toHaveText("Referral");
  await tabTo(page, form.getByRole("button", { name: "Add lead" }));
  await page.keyboard.press("Enter");
  await expect(dialog(page, NAME)).toBeVisible();
});

test("schedules a follow-up with the keyboard only", async ({ page, request }) => {
  await page.goto("/follow-ups?view=upcoming");
  await tabTo(page, page.getByRole("button", { name: "Schedule follow-up" }));
  await page.keyboard.press("Enter");
  const form = dialog(page, "Schedule follow-up");
  await typeInto(page, form.getByLabel("Find customer"), NAME);
  const customer = form.getByLabel(/^Customer/);
  await expect(customer.locator("option", { hasText: NAME })).toHaveCount(1);
  await typeInto(page, customer, NAME);
  await expect(customer.locator("option:checked")).toContainText(NAME);
  const person = form.getByLabel("Salesperson");
  await typeInto(page, person, "Aarav");
  await expect(person.locator("option:checked")).toContainText("Aarav");

  // Date and time segments are typed in the order the browser shows them.
  const due = form.getByLabel("Due (IST)");
  const [date] = ahead(5, "14:30").split("T");
  const [year, month, day] = date!.split("-");
  await tabTo(page, due);
  const monthFirst = await page.evaluate(() =>
    new Intl.DateTimeFormat(navigator.language).format(new Date(2026, 10, 25)).startsWith("11"),
  );
  await page.keyboard.type(monthFirst ? `${month}${day}${year}` : `${day}${month}${year}`);
  await page.keyboard.press("ArrowRight");
  await page.keyboard.type("0230p");
  await expect(due).toHaveValue(`${date}T14:30`);

  await typeInto(page, form.getByLabel("Notes"), "Booked without a mouse");
  await tabTo(page, form.getByRole("button", { name: "Schedule", exact: true }));
  await page.keyboard.press("Enter");
  await expect(form).toBeHidden();
  // The Upcoming list is paginated, so read the saved record from the customer.
  const [lead] = await api<{ id: string }[]>(request, `/api/leads?q=${encodeURIComponent(NAME)}`);
  const detail = await api<{ followUps: { notes: string; dueAt: string }[] }>(
    request,
    `/api/leads/${lead!.id}`,
  );
  expect(detail.followUps).toEqual([
    expect.objectContaining({
      notes: "Booked without a mouse",
      dueAt: new Date(`${date}T14:30:00+05:30`).toISOString(),
    }),
  ]);
});
