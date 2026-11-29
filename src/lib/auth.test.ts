import { describe, expect, it } from "vitest";
import { deviceToken, isValidDeviceCookie, isValidUnlockKey } from "./auth";

const secret = "a".repeat(64);

describe("device auth", () => {
  it("accepts the correct unlock key only", () => {
    expect(isValidUnlockKey(secret, secret)).toBe(true);
    expect(isValidUnlockKey("wrong", secret)).toBe(false);
    expect(isValidUnlockKey(null, secret)).toBe(false);
    expect(isValidUnlockKey("", secret)).toBe(false);
  });

  it("accepts a cookie derived from the secret, never the secret itself", () => {
    expect(isValidDeviceCookie(deviceToken(secret), secret)).toBe(true);
    expect(isValidDeviceCookie(secret, secret)).toBe(false);
    expect(isValidDeviceCookie(undefined, secret)).toBe(false);
  });

  it("invalidates cookies when the secret is rotated", () => {
    expect(isValidDeviceCookie(deviceToken(secret), "b".repeat(64))).toBe(false);
  });
});
