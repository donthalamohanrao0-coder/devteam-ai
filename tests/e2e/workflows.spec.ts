import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { ahead, api, dialog, watchErrors } from "./helpers";

// One customer's journey. The tests build on each other.
test.describe.configure({ mode: "serial" });

const NAME = "Zeenat Testcase";
const PHONE = "98480 12345";
let leadId = "";

test("adds a lead, with validation (scenarios 1, 3, 7)", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/leads?new=1");
  const form = dialog(page, "Add lead");
  await form.getByRole("button", { name: "Add lead" }).click();
  await expect(form.getByRole("alert")).toContainText("Full name is required");

  await form.getByLabel("Full name").fill(NAME);
  await form.getByLabel("Phone").fill("12345");
  await form.getByLabel("Email").fill("bad");
  await form.getByLabel("Preferred property type").selectOption({ label: "Apartment" });
  await form.getByLabel("Lead source").selectOption({ label: "Website" });
  await form.getByLabel("Minimum budget").fill("9000000");
  await form.getByLabel("Maximum budget").fill("8000000");
  await form.getByRole("button", { name: "Add lead" }).click();
  await expect(form.getByLabel("Phone")).toHaveAttribute("aria-invalid", "true");
  await expect(form.getByLabel("Email")).toHaveAttribute("aria-invalid", "true");
  await expect(form.getByLabel("Maximum budget")).toHaveAttribute("aria-invalid", "true");

  await form.getByLabel("Phone").fill(PHONE);
  await form.getByLabel("Email").fill("zeenat@example.com");
  await form.getByLabel("Maximum budget").fill("11000000");
  await form.getByRole("button", { name: "Add lead" }).click();

  await expect(dialog(page, NAME)).toBeVisible();
  leadId = new URL(page.url()).searchParams.get("lead") ?? "";
  expect(leadId).not.toBe("");
  await page.reload();
  await expect(dialog(page, NAME)).toBeVisible();
  expect(errors).toEqual([]);
});

test("warns about a duplicate phone and offers the lead (scenario 2)", async ({ page }) => {
  await page.goto("/leads?new=1");
  const form = dialog(page, "Add lead");
  await form.getByLabel("Full name").fill("Someone Else");
  await form.getByLabel("Phone").fill("+91-98480-12345");
  await form.getByLabel("Preferred property type").selectOption({ label: "Villa" });
  await form.getByLabel("Lead source").selectOption({ label: "Website" });
  await form.getByRole("button", { name: "Add lead" }).click();
  await expect(form).toContainText(`${NAME} already uses this phone number`);
  await form.getByRole("button", { name: "Open existing lead" }).click();
  await expect(dialog(page, NAME)).toBeVisible();
});

test("edits, links a property and adds a note (scenarios 4, 12-14)", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto(`/leads?lead=${leadId}`);
  const drawer = dialog(page, NAME);

  await drawer.getByRole("button", { name: "Edit", exact: true }).click();
  const form = dialog(page, `Edit ${NAME}`);
  await form.getByLabel("Preferred location").fill("Kokapet");
  await form.getByRole("button", { name: "Save changes" }).click();
  await expect(form).toBeHidden();
  await expect(drawer).toContainText("Kokapet");

  await drawer.getByRole("tab", { name: /Properties/ }).click();
  await drawer.getByLabel("Property to link").selectOption({ index: 1 });
  await drawer.getByRole("button", { name: "Link", exact: true }).click();
  await expect(drawer.getByRole("button", { name: /^Unlink / })).toHaveCount(1);

  await drawer.getByRole("tab", { name: "Timeline" }).click();
  await drawer.getByLabel("Add a note").fill("Prefers evening calls");
  await drawer.getByRole("button", { name: "Save note" }).click();
  const panel = drawer.getByRole("tabpanel");
  await expect(panel).toContainText("Prefers evening calls");
  await expect(panel).toContainText(/Lead created/);
  await expect(panel).toContainText(/Linked property/);
  expect(errors).toEqual([]);
});

test("schedules and completes a follow-up (scenarios 8, 9)", async ({ page }) => {
  await page.goto(`/leads?lead=${leadId}`);
  const drawer = dialog(page, NAME);
  await drawer.getByRole("tab", { name: /Follow-ups/ }).click();
  await drawer.getByRole("button", { name: "Schedule follow-up" }).click();
  const form = dialog(page, "Schedule follow-up");
  await form.getByLabel("Salesperson").selectOption({ index: 1 });
  await form.getByLabel("Due (IST)").fill(ahead(2, "11:30"));
  await form.getByLabel("Notes").fill("Share price sheet");
  await form.getByRole("button", { name: "Schedule" }).click();
  await expect(form).toBeHidden();
  await expect(drawer).toContainText("Share price sheet");
  await expect(drawer).toContainText("11:30");

  await drawer.getByRole("button", { name: "Complete" }).click();
  const done = dialog(page, "Complete follow-up");
  await done.getByRole("button", { name: "Mark completed" }).click();
  await expect(done).toBeHidden();
  await expect(drawer.getByRole("tabpanel")).toContainText("Completed");

  await page.goto("/follow-ups?view=completed");
  await expect(page.getByRole("main")).toContainText(NAME);
});

test("schedules a visit, rejects an overlap, completes it (scenarios 10, 11)", async ({ page }) => {
  await page.goto(`/leads?lead=${leadId}`);
  const drawer = dialog(page, NAME);
  await drawer.getByRole("tab", { name: /Visits/ }).click();

  const fill = async (time: string) => {
    await drawer.getByRole("button", { name: "Schedule site visit" }).click();
    const form = dialog(page, "Schedule site visit");
    await form.getByLabel("Property").selectOption({ index: 1 });
    await form.getByLabel("Salesperson").selectOption({ index: 1 });
    // Far enough ahead that the seed has nothing booked.
    await form.getByLabel("Start (IST)").fill(ahead(120, time));
    await form.getByRole("button", { name: "Schedule visit" }).click();
    return form;
  };

  await expect(await fill("10:00")).toBeHidden();
  await expect(drawer).toContainText("10:00");
  await expect(drawer).toContainText("Site Visit Scheduled");

  const clash = await fill("10:30");
  await expect(clash.getByRole("alert")).toContainText("already has a visit");
  await clash.getByRole("button", { name: "Cancel" }).click();

  await expect(await fill("11:00")).toBeHidden();

  await drawer.getByRole("button", { name: "Complete" }).first().click();
  const done = dialog(page, "Complete site visit");
  await done.getByLabel("Customer feedback").fill("Liked the floor plan");
  await done.getByRole("button", { name: "Mark completed" }).click();
  await expect(done).toBeHidden();
  await expect(drawer).toContainText("Liked the floor plan");

  await page.goto("/site-visits");
  await expect(page.getByRole("tablist", { name: "Site visit views" })).toBeVisible();
});

test("moves the card by keyboard and by drag, persisting (scenarios 6, 7)", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/pipeline?q=Zeenat");
  const column = (stage: string) =>
    page.getByRole("region", { name: new RegExp(`^${stage}, `) });
  await expect(column("Site Visit Scheduled")).toContainText(NAME);

  const menu = page.getByRole("button", { name: `Move to stage: ${NAME}` });
  await menu.focus();
  await page.keyboard.press("Enter");
  const item = page.getByRole("menuitem", { name: "Negotiation" });
  await expect(item).toBeVisible();
  for (let i = 0; i < 8; i += 1) {
    if (await item.evaluate((node) => node === document.activeElement)) break;
    await page.keyboard.press("ArrowDown");
  }
  await expect(item).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(column("Negotiation")).toContainText(NAME);
  await page.reload();
  await expect(column("Negotiation")).toContainText(NAME);

  // Wide enough for all seven columns: the mouse cannot reach an off-screen column.
  await page.setViewportSize({ width: 2500, height: 900 });
  const from = await column("Negotiation").getByText(NAME).boundingBox();
  const to = await column("Qualified").boundingBox();
  if (!from || !to) throw new Error("Card or column not on screen");
  // Drag from just below the name so the link is not clicked.
  await page.mouse.move(from.x + 5, from.y + from.height + 8);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + 80, { steps: 20 });
  await page.mouse.up();
  await expect(column("Qualified")).toContainText(NAME);
  await page.reload();
  await expect(column("Qualified")).toContainText(NAME);
  expect(errors).toEqual([]);
});

test("closes the deal and the dashboard reflects it (scenarios 15, 16)", async ({
  page,
  request,
}) => {
  type Dashboard = { metrics: { closedDeals: number; closedDealValue: number } };
  const before = (await api<Dashboard>(request, "/api/dashboard")).metrics;

  await page.goto(`/leads?lead=${leadId}`);
  const drawer = dialog(page, NAME);
  await drawer.getByLabel("Move to stage").selectOption({ label: "Closed Won" });
  const form = dialog(page, "Mark as Closed Won");
  await form.getByRole("button", { name: "Close deal" }).click();
  await expect(form.getByRole("alert")).toBeVisible();
  await form.getByLabel("Deal value").fill("10500000");
  await form.getByRole("button", { name: "Close deal" }).click();
  await expect(form).toBeHidden();
  await expect(drawer).toContainText("Closed deal value");

  const after = (await api<Dashboard>(request, "/api/dashboard")).metrics;
  expect(after.closedDeals).toBe(before.closedDeals + 1);
  expect(after.closedDealValue).toBe(before.closedDealValue + 10_500_000);

  await page.goto("/");
  const main = page.getByRole("main");
  await expect(main.getByText("Closed deals", { exact: true }).locator("..")).toContainText(
    String(after.closedDeals),
  );
  await expect(main).not.toContainText(/revenue/i);
});

test("archives and restores (scenario 5)", async ({ page }) => {
  await page.goto(`/leads?lead=${leadId}`);
  const drawer = dialog(page, NAME);
  await drawer.getByRole("button", { name: "Archive" }).click();
  await page.getByRole("button", { name: "Archive lead" }).click();
  await expect(drawer.getByRole("button", { name: "Restore" })).toBeVisible();

  await page.goto("/leads?q=Zeenat");
  await expect(page.getByText("No leads match these filters")).toBeVisible();
  await page.goto("/leads?q=Zeenat&archived=true");
  await expect(page.getByRole("table").getByRole("link", { name: NAME })).toBeVisible();

  await page.goto(`/leads?lead=${leadId}`);
  await drawer.getByRole("button", { name: "Restore" }).click();
  await expect(drawer.getByRole("button", { name: "Archive" })).toBeVisible();
});

test("downloads leads and report CSVs (scenario 17)", async ({ page }) => {
  await page.goto("/leads?q=Zeenat");
  const [leads] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Export CSV" }).click(),
  ]);
  const text = await readFile(await leads.path(), "utf8");
  expect(text.startsWith("\uFEFFLead ID,")).toBe(true);
  expect(text).toContain(NAME);

  for (const type of [
    "sources",
    "salespeople",
    "conversion",
    "property-demand",
    "deal-value",
    "follow-ups",
    "site-visits",
  ]) {
    await page.goto(`/reports?type=${type}`);
    await expect(page.getByRole("table"), type).toBeVisible();
    const [file] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("link", { name: "Export CSV" }).click(),
    ]);
    expect(file.suggestedFilename()).toContain(type);
  }
});
