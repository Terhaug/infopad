import { describe, expect, it } from "vitest";
import { isTooOld } from "./cache-age";

const now = Date.parse("2026-11-29T03:04:00Z");

describe("isTooOld", () => {
  it("flags a copy from yesterday afternoon as too old (the 03:04 bug)", () => {
    expect(isTooOld("Sat, 28 Nov 2026 12:29:00 GMT", now, 60)).toBe(true);
  });
  it("accepts a copy within the limit", () => {
    expect(isTooOld("Sun, 29 Nov 2026 03:03:30 GMT", now, 60)).toBe(false);
  });
  it("treats a missing or invalid Date header as fresh", () => {
    expect(isTooOld(null, now, 60)).toBe(false);
    expect(isTooOld("garbage", now, 60)).toBe(false);
  });
});
