import { describe, expect, it } from "vitest";
import { formatClock, formatHourRange, isWithinHours, osloDateKey, osloOffset } from "./time";

describe("formatClock", () => {
  it("formats Oslo time as HH:MM (winter, UTC+1)", () => {
    expect(formatClock("2026-11-30T06:42:00Z")).toBe("07:42");
  });

  it("handles summer time (UTC+2) and midnight", () => {
    expect(formatClock("2026-06-30T22:05:00Z")).toBe("00:05");
  });
});

describe("osloDateKey", () => {
  it("uses the Oslo calendar date", () => {
    expect(osloDateKey("2026-11-30T23:30:00Z")).toBe("2026-12-01");
  });
});

describe("isWithinHours", () => {
  const quiet = { start: 0, end: 5 };
  it("is true inside the quiet window", () => {
    expect(isWithinHours("2026-11-30T00:30:00Z", quiet)).toBe(true); // 01:30 Oslo
  });
  it("is false at the end boundary and outside", () => {
    expect(isWithinHours("2026-11-30T04:00:00Z", quiet)).toBe(false); // 05:00 Oslo
    expect(isWithinHours("2026-11-30T12:00:00Z", quiet)).toBe(false);
  });
  it("supports windows that wrap midnight (night mode 18–08)", () => {
    const night = { start: 18, end: 8 };
    expect(isWithinHours("2026-11-30T20:00:00Z", night)).toBe(true); // 21:00
    expect(isWithinHours("2026-11-30T06:00:00Z", night)).toBe(true); // 07:00
    expect(isWithinHours("2026-11-30T07:00:00Z", night)).toBe(false); // 08:00
  });
});

describe("osloOffset", () => {
  it("is +01:00 in winter and +02:00 in summer", () => {
    expect(osloOffset("2026-11-30T12:00:00Z")).toBe("+01:00");
    expect(osloOffset("2026-07-01T12:00:00Z")).toBe("+02:00");
  });
});

describe("formatHourRange", () => {
  it("formats Oslo hours, wrapping midnight", () => {
    expect(formatHourRange("2026-11-30T13:00:00Z")).toBe("14–15");
    expect(formatHourRange("2026-11-30T22:00:00Z", 3)).toBe("23–02");
  });
});
