import { describe, expect, it } from "vitest";

import {
  dinarsToMillimes,
  formatMillimes,
  millimesToDinars,
  parseMillimes,
} from "@/lib/money";

describe("formatMillimes", () => {
  it("formats the canonical example 19900 → 19,900 TND", () => {
    expect(formatMillimes(19900)).toBe("19,900 TND");
  });

  it("always shows three millime digits", () => {
    expect(formatMillimes(0)).toBe("0,000 TND");
    expect(formatMillimes(5)).toBe("0,005 TND");
    expect(formatMillimes(150000)).toBe("150,000 TND");
  });

  it("groups thousands of dinars", () => {
    expect(formatMillimes(1234567)).toBe("1 234,567 TND");
    expect(formatMillimes(1000000)).toBe("1 000,000 TND");
  });

  it("keeps the sign on negative amounts", () => {
    expect(formatMillimes(-500)).toBe("-0,500 TND");
    expect(formatMillimes(-19900)).toBe("-19,900 TND");
  });

  it("honours currency and separator options", () => {
    expect(formatMillimes(19900, { currency: null })).toBe("19,900");
    expect(formatMillimes(19900, { decimalSeparator: "." })).toBe("19.900 TND");
    expect(formatMillimes(19900, { currency: "DT" })).toBe("19,900 DT");
  });

  it("refuses non-integer millimes (no float amounts)", () => {
    expect(() => formatMillimes(19.9)).toThrow();
    expect(() => formatMillimes(100.5)).toThrow();
  });
});

describe("parseMillimes", () => {
  it("accepts comma or dot as the decimal separator", () => {
    expect(parseMillimes("19,900")).toBe(19900);
    expect(parseMillimes("19.900")).toBe(19900);
  });

  it("right-pads the millime fraction to three digits", () => {
    expect(parseMillimes("19,9")).toBe(19900);
    expect(parseMillimes("0,09")).toBe(90);
    expect(parseMillimes("0,009")).toBe(9);
  });

  it("handles integers, spaces, currency suffix and sign", () => {
    expect(parseMillimes("150")).toBe(150000);
    expect(parseMillimes("1 234,567")).toBe(1234567);
    expect(parseMillimes("19,900 TND")).toBe(19900);
    expect(parseMillimes("19,900 DT")).toBe(19900);
    expect(parseMillimes("-0,500")).toBe(-500);
    expect(parseMillimes(",5")).toBe(500);
  });

  it("rejects malformed input", () => {
    expect(() => parseMillimes("")).toThrow();
    expect(() => parseMillimes("abc")).toThrow();
    expect(() => parseMillimes("1,2,3")).toThrow();
  });

  it("round-trips with formatMillimes", () => {
    for (const m of [0, 5, 900, 19900, 150000, 1234567]) {
      expect(parseMillimes(formatMillimes(m))).toBe(m);
    }
  });
});

describe("dinars <-> millimes conversion is float-safe", () => {
  it("rounds decimal dinar input to whole millimes", () => {
    expect(dinarsToMillimes(19.9)).toBe(19900);
    expect(dinarsToMillimes(0.1)).toBe(100);
    expect(dinarsToMillimes(0.001)).toBe(1);
  });

  it("keeps totals exact where naive float math would drift", () => {
    // 0.1 + 0.2 !== 0.3 in float; integer millimes make it exact.
    const total = dinarsToMillimes(0.1) + dinarsToMillimes(0.2);
    expect(total).toBe(300);
    expect(formatMillimes(total)).toBe("0,300 TND");
  });

  it("millimesToDinars is the display-only inverse", () => {
    expect(millimesToDinars(19900)).toBeCloseTo(19.9, 10);
    expect(() => millimesToDinars(19.9)).toThrow();
  });
});
