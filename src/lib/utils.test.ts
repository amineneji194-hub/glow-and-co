import { describe, expect, it } from "vitest";

import { cn } from "@/lib/utils";

// Smoke test proving the Vitest setup runs; cn() is exercised more meaningfully
// by the components that use it.
describe("cn", () => {
  it("joins class names", () => {
    expect(cn("a", "b")).toBe("a b");
  });

  it("drops falsy values", () => {
    expect(cn("a", false && "b", undefined, "c")).toBe("a c");
  });

  it("merges conflicting Tailwind classes, last wins", () => {
    expect(cn("p-2", "p-4")).toBe("p-4");
  });
});
