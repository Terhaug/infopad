import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getAdmin } from "@/lib/access/auth";
import { redirectUri, requestOrigin, STATE_COOKIE, STATE_MAX_AGE } from "@/lib/spotify/oauth";
import { authorizeUrl } from "@/lib/spotify/tokens";

/** "Koble til Spotify": send the browser to Spotify's consent page with a one-time state. */
export async function GET(request: NextRequest) {
  // Spotify rejects "localhost" redirect URIs (only 127.0.0.1 is allowed for local development),
  // and cookies are per host, so explain it instead of sending the user to a Spotify error page.
  const origin = requestOrigin(request.headers, request.nextUrl);
  if (new URL(origin).hostname === "localhost") {
    return NextResponse.redirect(new URL("/kontroller?spotify=localhost", origin));
  }
  // Connecting the household account is admin-only; approved devices and other users may only play music.
  if (!(await getAdmin(request.headers))) {
    return NextResponse.redirect(new URL("/logg-inn?neste=%2Fkontroller%3Fvis%3Dmusikk", origin));
  }
  const state = randomBytes(24).toString("base64url");
  const response = NextResponse.redirect(authorizeUrl(state, redirectUri(origin)));
  response.cookies.set(STATE_COOKIE, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax", // the callback is a top-level redirect from Spotify
    path: "/api/spotify/callback",
    maxAge: STATE_MAX_AGE,
  });
  return response;
}
