import { describe, expect, it } from "vitest";
import { istDateKey, istInputToIso, toDateTimeInput } from "@/lib/format";
import { istDate, istInterval, resolveRange } from "@/server/lib/ist";
import { overlaps, slotFrom } from "@/server/lib/schedule";

// 18:30:00Z is 00:00 IST of the next day.
const beforeMidnight = new Date("2026-03-31T18:29:59.999Z");
const atMidnight = new Date("2026-03-31T18:30:00.000Z");

describe("IST day boundaries (AC-20)", () => {
  it("changes date and month at IST midnight", () => {
    expect(istDate(beforeMidnight)).toBe("2026-03-31");
    expect(istDate(atMidnight)).toBe("2026-04-01");
    expect(istDateKey(atMidnight)).toBe("2026-04-01");
  });

  it("builds a half-open interval for inclusive dates", () => {
    const { gte, lt } = istInterval("2026-04-01", "2026-04-01");
    expect(gte).toEqual(atMidnight);
    expect(lt.toISOString()).toBe("2026-04-01T18:30:00.000Z");
  });

  it.each([
    ["today", "2026-04-01"],
    ["7d", "2026-03-26"],
    ["30d", "2026-03-03"],
    ["month", "2026-04-01"],
  ] as const)("resolves %s from the IST date", (range, from) => {
    expect(resolveRange({ range }, atMidnight)).toEqual({ preset: range, from, to: "2026-04-01" });
  });

  it("defaults to the last 30 days", () => {
    expect(resolveRange({}, atMidnight)).toMatchObject({ preset: "30d", from: "2026-03-03" });
  });

  it("round-trips a datetime-local value as India time", () => {
    const iso = istInputToIso("2026-04-01T00:00");
    expect(iso).toBe("2026-03-31T18:30:00.000Z");
    expect(toDateTimeInput(iso)).toBe("2026-04-01T00:00");
  });
});

describe("visit overlap (BR-11, AC-14)", () => {
  const at = (time: string, minutes = 60) =>
    slotFrom(new Date(`2026-04-01T${time}:00Z`), minutes);
  const base = at("10:00");

  it.each([
    ["identical", at("10:00"), true],
    ["partial before", at("09:30"), true],
    ["partial after", at("10:30"), true],
    ["contained", at("10:15", 15), true],
    ["containing", at("09:00", 180), true],
    ["back to back before", at("09:00"), false],
    ["back to back after", at("11:00"), false],
  ])("%s", (_name, other, expected) => {
    expect(overlaps(base, other)).toBe(expected);
    expect(overlaps(other, base)).toBe(expected);
  });
});
