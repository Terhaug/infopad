import { describe, expect, it } from "vitest";
import { isNewBuild, isStale, shouldNightlyReload } from "./kiosk";

const at = (iso: string) => new Date(iso).getTime();

describe("isStale", () => {
  const now = at("2026-11-30T12:00:00Z");
  it("is stale only past the limit", () => {
    expect(isStale("2026-11-30T11:58:30Z", now, 180)).toBe(false);
    expect(isStale("2026-11-30T11:56:00Z", now, 180)).toBe(true);
  });
  it("treats unknown age as fresh", () => {
    expect(isStale(undefined, now, 180)).toBe(false);
    expect(isStale("nonsense", now, 180)).toBe(false);
  });
});

describe("shouldNightlyReload", () => {
  // 04:10 Oslo in winter = 03:10Z
  const night = at("2026-11-30T03:10:00Z");
  it("reloads during the reload hour when the page is old", () => {
    expect(shouldNightlyReload(night, at("2026-11-29T15:00:00Z"), 4)).toBe(true);
  });
  it("does not reload a page loaded within the last hour", () => {
    expect(shouldNightlyReload(night, at("2026-11-30T03:05:00Z"), 4)).toBe(false);
  });
  it("does not reload outside the reload hour", () => {
    expect(shouldNightlyReload(at("2026-11-30T04:10:00Z"), at("2026-11-29T15:00:00Z"), 4)).toBe(false);
  });
});

describe("isNewBuild", () => {
  it("detects a different deployed build", () => {
    expect(isNewBuild("abc", "def")).toBe(true);
    expect(isNewBuild("abc", "abc")).toBe(false);
  });
  it("never reloads in dev or on a bad response", () => {
    expect(isNewBuild("dev", "def")).toBe(false);
    expect(isNewBuild("abc", undefined)).toBe(false);
    expect(isNewBuild("abc", "")).toBe(false);
  });
});
