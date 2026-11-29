import { describe, expect, it } from "vitest";
import { isUsable, nextTokenRow } from "./token-row";

const seal = (s: string) => `sealed(${s})`;
const now = Date.UTC(2026, 10, 29, 12);

describe("nextTokenRow", () => {
  it("stores everything sealed on first connect", () => {
    const row = nextTokenRow(
      null,
      { access_token: "A", expires_in: 3600, refresh_token: "R", scope: "s1 s2" },
      now,
      seal,
    );
    expect(row).toEqual({
      refreshTokenEnc: "sealed(R)",
      accessTokenEnc: "sealed(A)",
      accessTokenExpiresAt: new Date(now + 3600_000),
      scopes: "s1 s2",
    });
  });

  it("keeps the old refresh token when Spotify doesn't rotate it", () => {
    const row = nextTokenRow(
      { refreshTokenEnc: "old", scopes: "s" },
      { access_token: "A2", expires_in: 60 },
      now,
      seal,
    );
    expect(row.refreshTokenEnc).toBe("old");
    expect(row.scopes).toBe("s");
  });

  it("replaces the refresh token when Spotify rotates it", () => {
    const row = nextTokenRow(
      { refreshTokenEnc: "old", scopes: "s" },
      { access_token: "A2", expires_in: 60, refresh_token: "R2" },
      now,
      seal,
    );
    expect(row.refreshTokenEnc).toBe("sealed(R2)");
  });

  it("fails without any refresh token", () => {
    expect(() => nextTokenRow(null, { access_token: "A", expires_in: 60 }, now, seal)).toThrow();
  });
});

describe("isUsable", () => {
  it("needs more than the margin left", () => {
    expect(isUsable(new Date(now + 120_000), now)).toBe(true);
    expect(isUsable(new Date(now + 30_000), now)).toBe(false);
    expect(isUsable(null, now)).toBe(false);
  });
});
