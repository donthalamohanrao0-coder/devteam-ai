import { expect, test } from "@playwright/test";
import { ahead, dialog, watchErrors } from "./helpers";

test("adds a property and finds it in grid and list (AC-10)", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/properties?new=1");
  const form = dialog(page, "Add property");
  await form.getByRole("button", { name: "Add property" }).click();
  await expect(form.getByRole("alert")).toBeVisible();
  await form.getByLabel("Name").fill("Zircon Test Heights");
  await form.getByLabel("Type").selectOption({ label: "Apartment" });
  await form.getByLabel("Builder").fill("Test Builder");
  await form.getByLabel("Location").fill("Narsingi");
  await form.getByLabel("Price").fill("9500000");
  await form.getByLabel("Area").fill("1450");
  await form.getByRole("button", { name: "Add property" }).click();
  await expect(form).toBeHidden();

  await page.goto("/properties?q=Zircon");
  await expect(page.getByRole("main")).toContainText("Zircon Test Heights");
  await page.getByRole("button", { name: "List view" }).click();
  await expect(page.getByRole("table")).toContainText("Zircon Test Heights");
  await page.getByRole("button", { name: "Grid view" }).click();
  await expect(page.getByRole("heading", { name: "Zircon Test Heights" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("adds and deactivates a salesperson (AC-16)", async ({ page }) => {
  await page.goto("/team");
  await page.getByRole("button", { name: "Add salesperson" }).click();
  const form = dialog(page, "Add salesperson");
  await form.getByLabel("Name").fill("Yamini Testcase");
  await form.getByLabel("Email").fill("yamini.testcase@example.com");
  await form.getByLabel("Phone").fill("98480 54321");
  await form.getByLabel("Job title").fill("Sales Executive");
  await form.getByRole("button", { name: "Add salesperson" }).click();
  await expect(form).toBeHidden();

  const row = page.getByRole("row", { name: /Yamini Testcase/ });
  await row.getByRole("button", { name: "Deactivate" }).click();
  await page.getByRole("dialog").or(page.getByRole("alertdialog")).getByRole("button", {
    name: "Deactivate",
  }).click();
  await expect(row.getByRole("button", { name: "Activate", exact: true })).toBeVisible();
});

test("saves settings and a new lead source (AC-18)", async ({ page }) => {
  await page.goto("/settings");
  const name = page.getByLabel("Agency name");
  const original = await name.inputValue();
  await name.fill("UrbanNest Test Agency");
  await page.getByRole("button", { name: /^Save/ }).click();
  await expect(page.getByRole("status").filter({ hasText: /saved/i }).first()).toBeVisible();
  await page.reload();
  await expect(name).toHaveValue("UrbanNest Test Agency");
  await name.fill(original);
  await page.getByRole("button", { name: /^Save/ }).click();

  const sources = page.getByRole("tab", { name: /source/i });
  if (await sources.count()) await sources.click();
  await page.getByLabel("New source").fill("Hoarding Test");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByRole("main")).toContainText("Hoarding Test");
  await page.reload();
  if (await sources.count()) await sources.click();
  await expect(page.getByRole("main")).toContainText("Hoarding Test");
});

test("reschedules, edits, cancels and marks lost (AC-09, AC-10-13)", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/leads?new=1");
  const add = dialog(page, "Add lead");
  await add.getByLabel("Full name").fill("Xavier Testcase");
  await add.getByLabel("Phone").fill("98480 67890");
  await add.getByLabel("Preferred property type").selectOption({ label: "Villa" });
  await add.getByLabel("Lead source").selectOption({ label: "Referral" });
  await add.getByRole("button", { name: "Add lead" }).click();
  const drawer = dialog(page, "Xavier Testcase");
  await expect(drawer).toBeVisible();

  await drawer.getByRole("tab", { name: /Follow-ups/ }).click();
  await drawer.getByRole("button", { name: "Schedule follow-up" }).click();
  const create = dialog(page, "Schedule follow-up");
  await create.getByLabel("Salesperson").selectOption({ index: 2 });
  await create.getByLabel("Due (IST)").fill(ahead(3, "09:15"));
  await create.getByRole("button", { name: "Schedule" }).click();
  await drawer.getByRole("button", { name: "Reschedule" }).click();
  const move = dialog(page, "Reschedule follow-up");
  await move.getByLabel("Due (IST)").fill(ahead(4, "16:45"));
  await move.getByRole("button", { name: "Reschedule" }).click();
  await expect(drawer).toContainText("4:45");
  await drawer.getByRole("button", { name: "Edit", exact: true }).last().click();
  const edit = dialog(page, "Edit follow-up");
  await edit.getByLabel("Notes").fill("Edited note");
  await edit.getByRole("button", { name: "Save changes" }).click();
  await expect(drawer).toContainText("Edited note");
  await drawer.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.getByRole("button", { name: "Cancel follow-up" }).click();
  await expect(drawer.getByRole("tabpanel")).toContainText("Cancelled");

  await drawer.getByRole("tab", { name: /Visits/ }).click();
  await drawer.getByRole("button", { name: "Schedule site visit" }).click();
  const visit = dialog(page, "Schedule site visit");
  await visit.getByLabel("Property").selectOption({ index: 1 });
  await visit.getByLabel("Salesperson").selectOption({ index: 2 });
  await visit.getByLabel("Start (IST)").fill(ahead(130, "10:00"));
  await visit.getByRole("button", { name: "Schedule visit" }).click();
  await drawer.getByRole("button", { name: "Reschedule" }).click();
  const later = dialog(page, "Reschedule site visit");
  await later.getByLabel("Start (IST)").fill(ahead(131, "15:30"));
  await later.getByRole("button", { name: "Reschedule" }).click();
  await expect(drawer).toContainText("3:30");
  await drawer.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.getByRole("button", { name: "Cancel visit" }).click();
  await expect(drawer.getByRole("tabpanel")).toContainText("Cancelled");

  await drawer.getByLabel("Move to stage").selectOption({ label: "Closed Lost" });
  const lost = dialog(page, "Mark as Closed Lost");
  await lost.getByRole("button", { name: "Mark as lost" }).click();
  await expect(lost.getByRole("alert")).toBeVisible();
  await lost.getByLabel("Reason").fill("Chose another city");
  await lost.getByRole("button", { name: "Mark as lost" }).click();
  await expect(lost).toBeHidden();
  await drawer.getByRole("tab", { name: "Overview" }).click();
  await expect(drawer).toContainText("Chose another city");
  expect(errors).toEqual([]);
});

test("renames and deactivates a lead source, reactivates a salesperson", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/settings");
  await page.getByLabel("New source").fill("Kiosk Test");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  const item = (name: string) => page.getByRole("listitem").filter({ hasText: name });
  await item("Kiosk Test").getByRole("button", { name: "Rename" }).click();
  await page.getByLabel("New name for Kiosk Test").fill("Mall Kiosk Test");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await item("Mall Kiosk Test").getByRole("button", { name: "Deactivate" }).click();
  const confirm = page.getByRole("dialog").or(page.getByRole("alertdialog"));
  if (await confirm.isVisible()) await confirm.getByRole("button", { name: "Deactivate" }).click();
  await expect(item("Mall Kiosk Test").getByRole("button", { name: "Activate" })).toBeVisible();
  await page.reload();
  await expect(item("Mall Kiosk Test").getByRole("button", { name: "Activate" })).toBeVisible();

  await page.goto("/leads?new=1");
  const sources = dialog(page, "Add lead").getByLabel("Lead source").locator("option");
  await expect(sources.filter({ hasText: "Website" })).toHaveCount(1);
  await expect(sources.filter({ hasText: "Mall Kiosk Test" })).toHaveCount(0);

  // Yamini was deactivated by the earlier team test.
  await page.goto("/team");
  const row = page.getByRole("row", { name: /Yamini Testcase/ });
  await row.getByRole("button", { name: "Activate", exact: true }).click();
  if (await confirm.isVisible()) await confirm.getByRole("button", { name: "Activate" }).click();
  await expect(row.getByRole("button", { name: "Deactivate" })).toBeVisible();
  await page.reload();
  await expect(row.getByRole("button", { name: "Deactivate" })).toBeVisible();
  expect(errors).toEqual([]);
});
