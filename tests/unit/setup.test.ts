import { describe, expect, it } from "vitest";
import { cn } from "@/lib/utils";

// Setup smoke test: proves Vitest and the "@/..." alias work. Owner: sophia-qa.
describe("project foundation", () => {
  it("merges conflicting Tailwind classes", () => {
    expect(cn("px-2", "px-4")).toBe("px-4");
  });
});
