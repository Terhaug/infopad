import { timingSafeEqual } from "node:crypto";

export const STATE_COOKIE = "infopad_spotify_state";
export const STATE_MAX_AGE = 10 * 60;

/**
 * The origin the browser actually used. `nextUrl` can report "localhost" even for requests to
 * 127.0.0.1, so read the Host header (x-forwarded-* behind Vercel's proxy). A forged Host only
 * produces a redirect URI Spotify rejects, since it must match the app's registered URIs exactly.
 */
export function requestOrigin(headers: Headers, fallback: URL): string {
  const host = headers.get("x-forwarded-host") ?? headers.get("host") ?? fallback.host;
  const proto = headers.get("x-forwarded-proto") ?? fallback.protocol.replace(":", "");
  return `${proto}://${host}`;
}

/** Spotify sends the user back here. Must match a Redirect URI in the Spotify app exactly. */
export function redirectUri(origin: string): string {
  return `${origin}/api/spotify/callback`;
}

/** Constant-time comparison of the `state` from Spotify and the one in our cookie (CSRF). */
export function stateMatches(fromQuery: string | null, fromCookie: string | undefined): boolean {
  if (!fromQuery || !fromCookie || fromQuery.length !== fromCookie.length) return false;
  return timingSafeEqual(Buffer.from(fromQuery), Buffer.from(fromCookie));
}
