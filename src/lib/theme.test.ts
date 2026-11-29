import { describe, expect, it } from "vitest";
import { nextScheduledSwitch, parseOverride, resolveTheme, scheduledTheme, THEME_INIT_SCRIPT } from "./theme";

describe("scheduledTheme", () => {
  it("is light 08–18 and dark 18–08 (Oslo time)", () => {
    expect(scheduledTheme(new Date("2026-11-30T11:00:00Z"))).toBe("light"); // 12:00
    expect(scheduledTheme(new Date("2026-11-30T17:00:00Z"))).toBe("dark"); // 18:00
    expect(scheduledTheme(new Date("2026-11-30T06:59:00Z"))).toBe("dark"); // 07:59
    expect(scheduledTheme(new Date("2026-11-30T07:00:00Z"))).toBe("light"); // 08:00
  });
});

describe("resolveTheme", () => {
  const noon = new Date("2026-11-30T11:00:00Z");
  it("uses a valid override", () => {
    expect(resolveTheme(noon, { theme: "dark", until: noon.getTime() + 1000 })).toBe("dark");
  });
  it("ignores an expired override", () => {
    expect(resolveTheme(noon, { theme: "dark", until: noon.getTime() - 1 })).toBe("light");
  });
});

describe("nextScheduledSwitch", () => {
  it("finds 18:00 the same day during daytime", () => {
    expect(nextScheduledSwitch(new Date("2026-11-30T11:20:00Z")).toISOString()).toBe(
      "2026-11-30T17:00:00.000Z",
    );
  });
  it("finds 08:00 the next morning in the evening", () => {
    expect(nextScheduledSwitch(new Date("2026-11-30T20:00:00Z")).toISOString()).toBe(
      "2026-12-01T07:00:00.000Z",
    );
  });
  it("handles summer time (UTC+2)", () => {
    expect(nextScheduledSwitch(new Date("2026-06-30T10:00:00Z")).toISOString()).toBe(
      "2026-06-30T16:00:00.000Z",
    );
  });
});

describe("parseOverride", () => {
  it("parses valid JSON and rejects junk", () => {
    expect(parseOverride('{"theme":"light","until":5}')).toEqual({ theme: "light", until: 5 });
    expect(parseOverride('{"theme":"blue","until":5}')).toBeNull();
    expect(parseOverride("not json")).toBeNull();
    expect(parseOverride(null)).toBeNull();
  });
});

describe("THEME_INIT_SCRIPT", () => {
  it("is valid JavaScript", () => {
    expect(() => new Function(THEME_INIT_SCRIPT)).not.toThrow();
  });
});
