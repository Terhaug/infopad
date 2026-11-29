import { describe, expect, it } from "vitest";
import { accessLists, isAllowedEmail, parseAllowlist } from "./allowlist";
import { hashDeviceToken, looksLikeDeviceToken, newDeviceToken } from "./device-token";

describe("allowlist", () => {
  const list = parseAllowlist(" Me@Example.com, partner@example.com ;\nnot-an-email ");
  it("parses, trims and lowercases; drops junk", () => {
    expect([...list]).toEqual(["me@example.com", "partner@example.com"]);
  });
  it("matches case-insensitively and rejects others", () => {
    expect(isAllowedEmail("ME@example.com", list)).toBe(true);
    expect(isAllowedEmail("stranger@example.com", list)).toBe(false);
    expect(isAllowedEmail(undefined, list)).toBe(false);
  });
  it("lets nobody in when empty", () => {
    expect(isAllowedEmail("me@example.com", parseAllowlist(undefined))).toBe(false);
  });
});

describe("device tokens", () => {
  it("are random, well-formed and hashed (never stored in clear)", () => {
    const a = newDeviceToken();
    const b = newDeviceToken();
    expect(a).not.toBe(b);
    expect(looksLikeDeviceToken(a)).toBe(true);
    expect(hashDeviceToken(a)).toMatch(/^[0-9a-f]{64}$/);
    expect(hashDeviceToken(a)).not.toContain(a);
  });
  it("rejects malformed cookies before touching the database", () => {
    expect(looksLikeDeviceToken(undefined)).toBe(false);
    expect(looksLikeDeviceToken("short")).toBe(false);
    expect(looksLikeDeviceToken("a".repeat(42) + "!")).toBe(false);
  });
});

describe("safeNextPath", () => {
  it("allows same-site paths only", async () => {
    const { safeNextPath } = await import("./next-path");
    expect(safeNextPath("/kontroller?vis=musikk")).toBe("/kontroller?vis=musikk");
    expect(safeNextPath("//evil.example")).toBe("/");
    expect(safeNextPath("/\\evil.example")).toBe("/");
    expect(safeNextPath("https://evil.example")).toBe("/");
    expect(safeNextPath(undefined, "/enheter")).toBe("/enheter");
    expect(safeNextPath(["/energi", "/x"])).toBe("/energi");
  });
});

describe("accessLists", () => {
  it("admins are always allowed; allowed users are not admins", () => {
    const { allowed, admins } = accessLists({
      ALLOWED_EMAILS: "partner@example.com",
      ADMIN_EMAILS: "Me@example.com",
    });
    expect(isAllowedEmail("me@example.com", allowed)).toBe(true);
    expect(isAllowedEmail("partner@example.com", allowed)).toBe(true);
    expect(isAllowedEmail("me@example.com", admins)).toBe(true);
    expect(isAllowedEmail("partner@example.com", admins)).toBe(false);
  });
  it("has no admin when ADMIN_EMAILS is empty (fails closed)", () => {
    expect(accessLists({ ALLOWED_EMAILS: "me@example.com" }).admins.size).toBe(0);
  });
});
