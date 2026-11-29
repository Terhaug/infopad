import { describe, expect, it } from "vitest";
import { redirectUri, requestOrigin, stateMatches } from "./oauth";

describe("oauth helpers", () => {
  it("builds the callback URL from the origin", () => {
    expect(redirectUri("http://127.0.0.1:3000")).toBe("http://127.0.0.1:3000/api/spotify/callback");
  });

  it("only accepts an identical state", () => {
    expect(stateMatches("abc123", "abc123")).toBe(true);
    expect(stateMatches("abc123", "abc124")).toBe(false);
    expect(stateMatches("abc", "abc123")).toBe(false);
    expect(stateMatches(null, "abc")).toBe(false);
    expect(stateMatches("abc", undefined)).toBe(false);
  });
});

describe("requestOrigin", () => {
  const fallback = new URL("http://localhost:3000/api/spotify/login");
  it("uses the Host header the browser sent", () => {
    expect(requestOrigin(new Headers({ host: "127.0.0.1:3000" }), fallback)).toBe("http://127.0.0.1:3000");
  });
  it("prefers Vercel's forwarded host and protocol", () => {
    const headers = new Headers({
      host: "internal",
      "x-forwarded-host": "infopad.example",
      "x-forwarded-proto": "https",
    });
    expect(requestOrigin(headers, fallback)).toBe("https://infopad.example");
  });
  it("falls back to the URL", () => {
    expect(requestOrigin(new Headers(), fallback)).toBe("http://localhost:3000");
  });
});
