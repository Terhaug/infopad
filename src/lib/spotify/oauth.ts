import { timingSafeEqual } from "node:crypto";

export const STATE_COOKIE = "infopad_spotify_state";
export const STATE_MAX_AGE = 10 * 60;

/** Spotify sends the user back here. Must match a Redirect URI in the Spotify app exactly. */
export function redirectUri(origin: string): string {
  return `${origin}/api/spotify/callback`;
}

/** Constant-time comparison of the `state` from Spotify and the one in our cookie (CSRF). */
export function stateMatches(fromQuery: string | null, fromCookie: string | undefined): boolean {
  if (!fromQuery || !fromCookie || fromQuery.length !== fromCookie.length) return false;
  return timingSafeEqual(Buffer.from(fromQuery), Buffer.from(fromCookie));
}
