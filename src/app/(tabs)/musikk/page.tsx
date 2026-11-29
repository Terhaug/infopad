import { connection } from "next/server";
import { Suspense } from "react";
import { ConnectCard, MusicPlayer, MusicSkeleton } from "@/components/music/music-player";
import { WidgetError } from "@/components/widget";
import { WidgetBoundary } from "@/components/widget-boundary";
import { isConnected } from "@/lib/spotify/tokens";

const TITLE = "Musikk";

const RESULT_MESSAGES: Record<string, string> = {
  ok: "Spotify er koblet til.",
  avbrutt: "Tilkoblingen ble avbrutt.",
  feil: "Kunne ikke koble til Spotify. Prøv igjen.",
};

/** Musikk tab: Spotify for the household account. Goes back to Hjem after 5 min without a touch. */
export default function MusicPage({ searchParams }: PageProps<"/musikk">) {
  return (
    <section className="flex h-full min-h-0 flex-col gap-3">
      <h2 className="pl-1 text-sm font-medium tracking-[0.18em] text-muted-foreground uppercase">Spotify</h2>
      <div className="min-h-0 flex-1">
        <WidgetBoundary title={TITLE}>
          <Suspense fallback={<MusicSkeleton />}>
            <Music searchParams={searchParams} />
          </Suspense>
        </WidgetBoundary>
      </div>
    </section>
  );
}

async function Music({ searchParams }: { searchParams: PageProps<"/musikk">["searchParams"] }) {
  await connection();
  const result = (await searchParams).spotify;
  const message = typeof result === "string" ? RESULT_MESSAGES[result] : undefined;
  const connected = await isConnected().catch((error: unknown) => {
    console.error("Spotify status failed", error instanceof Error ? error.message : "unknown error");
    return null;
  });
  if (connected === null) return <WidgetError message="Fant ikke Spotify-oppsettet (database)." />;
  if (!connected) return <ConnectCard message={result === "ok" ? undefined : message} />;
  return <MusicPlayer notice={message} />;
}
