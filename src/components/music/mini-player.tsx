"use client";

import { Music } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { REFRESH, SPOTIFY } from "@/config/infopad";
import { isWithinHours } from "@/lib/time";
import { useSpotifyState } from "./use-spotify-state";

const subscribe = (cb: () => void) => {
  const id = setInterval(cb, 60_000);
  return () => clearInterval(id);
};
const getQuiet = () => isWithinHours(Date.now(), REFRESH.quietHours);
const getServerQuiet = () => true;

/**
 * One line "♪ Song – Artist" in the header on Hjem while something is playing. Tap → the music player on Kontroller.
 * Landscape only: in portrait the header has no room (the wall tablet runs in landscape).
 */
export function MiniPlayer() {
  const pathname = usePathname();
  const quiet = useSyncExternalStore(subscribe, getQuiet, getServerQuiet);
  const enabled = pathname === "/" && !quiet;
  const { state } = useSpotifyState({ intervalSeconds: SPOTIFY.miniPollSeconds, enabled });

  const track = state?.playback?.playing ? state.playback.track : null;
  if (!enabled || !track) return null;
  return (
    <Link
      href="/kontroller?vis=musikk"
      className="hidden max-w-[24rem] min-w-0 animate-in items-center gap-2 rounded-full bg-card px-4 py-2 text-base shadow-card duration-700 fade-in landscape:flex"
    >
      <Music className="size-4 shrink-0 text-sage" aria-hidden />
      <span className="truncate">
        {track.title}
        {track.artist && <span className="text-muted-foreground"> – {track.artist}</span>}
      </span>
    </Link>
  );
}
