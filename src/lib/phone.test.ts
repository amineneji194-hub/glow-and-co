import { describe, expect, it } from "vitest";

import {
  formatTnPhone,
  isValidTnPhone,
  normalizeTnPhone,
  toWaMeNumber,
} from "@/lib/phone";

describe("normalizeTnPhone", () => {
  it("normalizes every parity variant to the same E.164 number", () => {
    const expected = "+21629340101";
    for (const variant of [
      "29340101",
      "29 340 101",
      "29-340-101",
      "+216 29 340 101",
      "+21629340101",
      "0021629340101",
      "0029340101",
      "216 29 340 101",
      "(+216) 29.340.101",
    ]) {
      expect(normalizeTnPhone(variant)).toBe(expected);
    }
  });

  it("accepts the main mobile and landline prefixes", () => {
    expect(normalizeTnPhone("20123456")).toBe("+21620123456");
    expect(normalizeTnPhone("50123456")).toBe("+21650123456");
    expect(normalizeTnPhone("90123456")).toBe("+21690123456");
    expect(normalizeTnPhone("71123456")).toBe("+21671123456"); // fixe
  });

  it("rejects invalid numbers", () => {
    expect(() => normalizeTnPhone("")).toThrow();
    expect(() => normalizeTnPhone("1234567")).toThrow(); // trop court
    expect(() => normalizeTnPhone("293401011")).toThrow(); // trop long
    expect(() => normalizeTnPhone("12340101")).toThrow(); // commence par 1
    expect(() => normalizeTnPhone("abcdefgh")).toThrow();
    expect(() => normalizeTnPhone("+33612345678")).toThrow(); // indicatif étranger
  });
});

describe("isValidTnPhone", () => {
  it("mirrors normalizeTnPhone success/failure", () => {
    expect(isValidTnPhone("29 340 101")).toBe(true);
    expect(isValidTnPhone("+216 29 340 101")).toBe(true);
    expect(isValidTnPhone("nope")).toBe(false);
    expect(isValidTnPhone("+33612345678")).toBe(false);
  });
});

describe("formatTnPhone", () => {
  it("formats for display with grouped digits", () => {
    expect(formatTnPhone("+21629340101")).toBe("+216 29 340 101");
    expect(formatTnPhone("29340101")).toBe("+216 29 340 101");
  });
});

describe("toWaMeNumber", () => {
  it("returns digits only, without the plus", () => {
    expect(toWaMeNumber("+216 29 340 101")).toBe("21629340101");
    expect(toWaMeNumber("29340101")).toBe("21629340101");
  });
});
