import { describe, expect, it } from "vitest";

import {
  SALON_TIMEZONE,
  endOfSalonDay,
  formatInSalonTime,
  salonDayKey,
  startOfSalonDay,
  timezoneOffsetMinutes,
  zonedTimeToUtc,
} from "@/lib/time";

describe("Africa/Tunis has no DST (but the code never assumes it)", () => {
  it("is UTC+1 in both winter and summer", () => {
    const winter = new Date("2026-01-15T12:00:00Z");
    const summer = new Date("2026-07-15T12:00:00Z");
    expect(timezoneOffsetMinutes(winter, SALON_TIMEZONE)).toBe(60);
    expect(timezoneOffsetMinutes(summer, SALON_TIMEZONE)).toBe(60);
  });
});

describe("offset is read from the tz database, not hardcoded", () => {
  it("tracks DST for a zone that observes it (Europe/Paris)", () => {
    const winter = new Date("2026-01-15T12:00:00Z");
    const summer = new Date("2026-07-15T12:00:00Z");
    // If the offset were hardcoded to +1, the summer case would fail.
    expect(timezoneOffsetMinutes(winter, "Europe/Paris")).toBe(60);
    expect(timezoneOffsetMinutes(summer, "Europe/Paris")).toBe(120);
  });
});

describe("zonedTimeToUtc", () => {
  it("converts a salon wall-clock time to the right UTC instant", () => {
    const utc = zonedTimeToUtc("2026-08-15T10:00:00", SALON_TIMEZONE);
    expect(utc.toISOString()).toBe("2026-08-15T09:00:00.000Z");
  });

  it("respects DST when converting for a DST zone", () => {
    // Same wall time, different UTC instant depending on the season — proving the
    // conversion uses the tz database generally, not a fixed offset.
    expect(
      zonedTimeToUtc("2026-07-15T10:00:00", "Europe/Paris").toISOString(),
    ).toBe("2026-07-15T08:00:00.000Z");
    expect(
      zonedTimeToUtc("2026-01-15T10:00:00", "Europe/Paris").toISOString(),
    ).toBe("2026-01-15T09:00:00.000Z");
  });
});

describe("formatInSalonTime", () => {
  it("renders a UTC instant in salon wall-clock time", () => {
    const instant = new Date("2026-08-15T09:00:00Z");
    expect(formatInSalonTime(instant, "dd/MM/yyyy HH:mm")).toBe(
      "15/08/2026 10:00",
    );
  });

  it("uses the French locale for names", () => {
    const instant = new Date("2026-08-15T09:00:00Z"); // samedi
    expect(formatInSalonTime(instant, "EEEE").toLowerCase()).toBe("samedi");
  });
});

describe("salon day boundaries (returned in UTC)", () => {
  const instant = new Date("2026-08-15T09:00:00Z"); // 10:00 à Tunis

  it("startOfSalonDay is local midnight expressed in UTC", () => {
    expect(startOfSalonDay(instant).toISOString()).toBe(
      "2026-08-14T23:00:00.000Z",
    );
  });

  it("endOfSalonDay is local end-of-day expressed in UTC", () => {
    expect(endOfSalonDay(instant).toISOString()).toBe(
      "2026-08-15T22:59:59.999Z",
    );
  });

  it("salonDayKey uses the salon-local date", () => {
    // 2026-08-14T23:30:00Z is already 2026-08-15 00:30 in Tunis.
    expect(salonDayKey(new Date("2026-08-14T23:30:00Z"))).toBe("2026-08-15");
  });
});
