import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { decrypt, encrypt, parseKey } from "./crypto";

const key = randomBytes(32);

describe("encrypt/decrypt", () => {
  it("round-trips and never contains the plain text", () => {
    const sealed = encrypt("refresh-token-123", key);
    expect(sealed).not.toContain("refresh-token-123");
    expect(decrypt(sealed, key)).toBe("refresh-token-123");
  });

  it("uses a fresh IV each time", () => {
    expect(encrypt("same", key)).not.toBe(encrypt("same", key));
  });

  it("rejects tampering and the wrong key", () => {
    const sealed = encrypt("secret", key);
    const parts = sealed.split(".");
    parts[3] = Buffer.from("other").toString("base64url");
    expect(() => decrypt(parts.join("."), key)).toThrow();
    expect(() => decrypt(sealed, randomBytes(32))).toThrow();
  });
});

describe("parseKey", () => {
  it("accepts 32 bytes of base64 and rejects anything else", () => {
    expect(parseKey(randomBytes(32).toString("base64")).length).toBe(32);
    expect(() => parseKey("too-short")).toThrow();
    expect(() => parseKey(undefined)).toThrow();
  });
});
