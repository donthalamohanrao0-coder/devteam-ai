import { describe, expect, it } from "vitest";
import { toCsv } from "@/server/lib/csv";

const body = (cell: string | number | null) => toCsv(["h"], [[cell]]).split("\r\n")[1];

describe("CSV export (AC-21, scenario 17)", () => {
  it("starts with a BOM and header and ends rows with CRLF", () => {
    expect(toCsv(["a", "b"], [[1, null]])).toBe("\uFEFFa,b\r\n1,\r\n");
  });

  it.each(["=1+1", "+91", "-2", "@cmd", "\ttab"])("neutralises a formula cell %j", (cell) => {
    expect(body(cell)).toBe(`'${cell}`);
  });

  it("neutralises and quotes a leading carriage return", () => {
    expect(toCsv(["h"], [["\rx"]])).toBe('\uFEFFh\r\n"\'\rx"\r\n');
  });

  it("quotes commas, quotes and newlines", () => {
    expect(body('say "hi", ok')).toBe('"say ""hi"", ok"');
    expect(toCsv(["h"], [["a\nb"]])).toContain('"a\nb"');
  });

  it("writes numbers, including negative ones, as plain integers", () => {
    expect(body(12500000)).toBe("12500000");
    expect(body(-5)).toBe("-5");
  });
});
