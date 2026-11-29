import { unstable_rethrow } from "next/navigation";
import { connection, type NextRequest } from "next/server";
import { getDevices, getPlayback, SpotifyError } from "@/lib/spotify/api";
import { playerErrorMessage } from "@/lib/spotify/map";
import { SpotifyNotConnected } from "@/lib/spotify/tokens";

/**
 * What's playing (polled by the music widget on Kontroller and the mini player). `?devices=1` also lists devices.
 * Tokens never leave the server; this only returns display data.
 */
export async function GET(request: NextRequest) {
  await connection(); // always per request, never prerendered
  const headers = { "Cache-Control": "no-store" };
  try {
    const withDevices = request.nextUrl.searchParams.get("devices") === "1";
    const [playback, devices] = await Promise.all([getPlayback(), withDevices ? getDevices() : null]);
    return Response.json({ connected: true, playback, devices }, { headers });
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof SpotifyNotConnected) return Response.json({ connected: false }, { headers });
    if (error instanceof SpotifyError) {
      return Response.json(
        {
          connected: true,
          error: playerErrorMessage(error.status, error.reason),
          retryAfter: error.retryAfter,
        },
        { headers, status: error.status === 429 ? 429 : 200 },
      );
    }
    console.error("Spotify state failed", error instanceof Error ? error.message : "unknown error");
    return Response.json(
      { connected: true, error: "Fikk ikke kontakt med Spotify." },
      { headers, status: 502 },
    );
  }
}
