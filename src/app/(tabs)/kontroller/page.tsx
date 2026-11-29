import { connection } from "next/server";
import { Suspense } from "react";
import { ControlsBoard } from "@/components/controls/controls-board";
import type { SpotifyStatus } from "@/components/music/music-player";
import { Skeleton } from "@/components/widget";
import { WidgetBoundary } from "@/components/widget-boundary";
import { isConnected } from "@/lib/spotify/tokens";

const RESULT_MESSAGES: Record<string, string> = {
  ok: "Spotify er koblet til.",
  avbrutt: "Tilkoblingen ble avbrutt.",
  feil: "Kunne ikke koble til Spotify. Prøv igjen.",
  localhost: "Spotify godtar ikke localhost. Åpne http://127.0.0.1:3000 (og lås opp der) i stedet.",
};

/**
 * Kontroller tab: everything you control (music now; lights and heating mocked until Home
 * Assistant). Goes back to Hjem after 5 min without a touch. `?vis=musikk` opens the player.
 */
export default function ControlsPage({ searchParams }: PageProps<"/kontroller">) {
  return (
    <div className="h-full min-h-0">
      <WidgetBoundary title="Kontroller">
        <Suspense fallback={<ControlsSkeleton />}>
          <Controls searchParams={searchParams} />
        </Suspense>
      </WidgetBoundary>
    </div>
  );
}

async function Controls({ searchParams }: { searchParams: PageProps<"/kontroller">["searchParams"] }) {
  await connection();
  const { spotify: result, vis } = await searchParams;
  const notice = typeof result === "string" ? RESULT_MESSAGES[result] : undefined;
  const status: SpotifyStatus = await isConnected()
    .then((connected) => (connected ? "connected" : "disconnected") as SpotifyStatus)
    .catch((error: unknown) => {
      console.error("Spotify status failed", error instanceof Error ? error.message : "unknown error");
      return "error" as const;
    });
  return (
    <ControlsBoard spotify={status} notice={notice} initialExpanded={vis === "musikk" ? "music" : null} />
  );
}

function ControlsSkeleton() {
  return (
    <div className="grid h-full gap-4 landscape:grid-cols-3">
      <Skeleton className="h-full" />
      <Skeleton className="h-full" />
      <Skeleton className="h-full" />
    </div>
  );
}
