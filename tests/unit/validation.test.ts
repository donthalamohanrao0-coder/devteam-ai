import { describe, expect, it } from "vitest";
import {
  leadCreateSchema,
  normalizePhone,
  propertyCreateSchema,
  stageChangeSchema,
} from "@/lib/validation";

describe("phone normalisation (BR-01, BR-02, scenario 2)", () => {
  it.each([
    "6000000001",
    "60000 00001",
    "60000-00001",
    "(60000) 00001",
    "06000000001",
    "916000000001",
    "+916000000001",
    "+91 60000 00001",
    "  +91-60000-00001  ",
  ])("accepts %s", (input) => {
    expect(normalizePhone(input)).toBe("+916000000001");
  });

  it("keeps a 10-digit number that itself starts with 91", () => {
    expect(normalizePhone("9100000000")).toBe("+919100000000");
  });

  it.each([
    "",
    "5000000001",
    "600000001",
    "60000000011",
    "+1 600 000 0001",
    "60000abc01",
    "0916000000001",
    "++916000000001",
  ])("rejects %j", (input) => {
    expect(normalizePhone(input)).toBeNull();
  });
});

const lead = {
  fullName: "Ananya Rao",
  phone: "60000 00001",
  city: "Hyderabad",
  propertyType: "APARTMENT",
  sourceId: "src",
};

const fieldsWithErrors = (result: { error?: { issues: { path: PropertyKey[] }[] } }) =>
  result.error?.issues.map((issue) => issue.path.join(".")) ?? [];

describe("lead validation (AC-03, scenario 3)", () => {
  it("accepts the minimum lead", () => {
    expect(leadCreateSchema.safeParse(lead).success).toBe(true);
  });

  it.each(["fullName", "phone", "city", "propertyType", "sourceId"])("requires %s", (field) => {
    const result = leadCreateSchema.safeParse({ ...lead, [field]: undefined });
    expect(fieldsWithErrors(result)).toContain(field);
  });

  it("rejects blank required text, a bad email and unknown keys", () => {
    expect(leadCreateSchema.safeParse({ ...lead, fullName: "   " }).success).toBe(false);
    expect(leadCreateSchema.safeParse({ ...lead, email: "a@b" }).success).toBe(false);
    expect(leadCreateSchema.safeParse({ ...lead, stage: "CLOSED_WON" }).success).toBe(false);
  });

  it("turns empty optional fields into null", () => {
    const result = leadCreateSchema.parse({ ...lead, email: "", preferredLocation: "  " });
    expect(result.email).toBeNull();
    expect(result.preferredLocation).toBeNull();
  });

  it("rejects a minimum budget above the maximum and fractional or negative money", () => {
    const over = leadCreateSchema.safeParse({ ...lead, minBudget: 2, maxBudget: 1 });
    expect(fieldsWithErrors(over)).toContain("maxBudget");
    expect(leadCreateSchema.safeParse({ ...lead, maxBudget: 1.5 }).success).toBe(false);
    expect(leadCreateSchema.safeParse({ ...lead, maxBudget: -1 }).success).toBe(false);
    expect(leadCreateSchema.safeParse({ ...lead, minBudget: 5, maxBudget: 5 }).success).toBe(true);
  });
});

describe("stage change rules (BR-08, BR-09, AC-09)", () => {
  it("needs a value above zero and a date to close as won", () => {
    const result = stageChangeSchema.safeParse({ stage: "CLOSED_WON", closedDealValue: 0 });
    expect(fieldsWithErrors(result)).toEqual(
      expect.arrayContaining(["closedDealValue", "closingDate"]),
    );
  });

  it("needs a non-blank reason to close as lost", () => {
    const result = stageChangeSchema.safeParse({ stage: "CLOSED_LOST", lostReason: "  " });
    expect(fieldsWithErrors(result)).toContain("lostReason");
  });
});

describe("property validation (AC-10)", () => {
  const plot = {
    name: "Test Plot",
    type: "RESIDENTIAL_PLOT",
    location: "Kokapet",
    city: "Hyderabad",
    builder: "Test Builder",
    price: 5_000_000,
    areaSqft: 1800,
    status: "AVAILABLE",
    description: "",
    amenities: [],
  };

  it("allows a plot without bedrooms", () => {
    expect(propertyCreateSchema.safeParse(plot).success).toBe(true);
  });

  it.each(["https://example.com/a.png", "//example.com/a.png", "images/a.png"])(
    "rejects image reference %s",
    (imageRef) => {
      expect(propertyCreateSchema.safeParse({ ...plot, imageRef }).success).toBe(false);
    },
  );
});
