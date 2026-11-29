import { unstable_rethrow } from "next/navigation";
import { NextResponse, type NextRequest } from "next/server";
import { redirectUri, requestOrigin, STATE_COOKIE, stateMatches } from "@/lib/spotify/oauth";
import { getAdmin } from "@/lib/access/auth";
import { connect } from "@/lib/spotify/tokens";

/** Spotify redirects here after consent. Verifies `state`, stores the tokens (encrypted), opens the music player on Kontroller. */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const origin = requestOrigin(request.headers, request.nextUrl);
  const back = (result: "ok" | "avbrutt" | "feil") => {
    const response = NextResponse.redirect(new URL(`/kontroller?spotify=${result}&vis=musikk`, origin));
    response.cookies.delete({ name: STATE_COOKIE, path: "/api/spotify/callback" });
    return response;
  };

  if (!stateMatches(searchParams.get("state"), request.cookies.get(STATE_COOKIE)?.value)) return back("feil");
  if (!(await getAdmin(request.headers))) return back("feil");
  if (searchParams.get("error")) return back("avbrutt"); // e.g. access_denied
  const code = searchParams.get("code");
  if (!code) return back("feil");

  try {
    await connect(code, redirectUri(origin));
    return back("ok");
  } catch (error) {
    unstable_rethrow(error);
    console.error("Spotify connect failed", error instanceof Error ? error.message : "unknown error");
    return back("feil");
  }
}
