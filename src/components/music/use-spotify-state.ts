"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Device, Playback } from "@/lib/spotify/map";

export type SpotifyState = {
  connected: boolean;
  playback?: Playback | null;
  devices?: Device[] | null;
  error?: string;
  retryAfter?: number;
};

/**
 * Polls /api/spotify/state while the page is visible (and `enabled`). Backs off when Spotify
 * asks us to (429 Retry-After). `refresh()` fetches right away (after a control was used).
 */
export function useSpotifyState({
  intervalSeconds,
  devices = false,
  enabled = true,
}: {
  intervalSeconds: number;
  devices?: boolean;
  enabled?: boolean;
}) {
  const [state, setState] = useState<SpotifyState | null>(null);
  const [fetchedAt, setFetchedAt] = useState(0);
  const pauseUntil = useRef(0);

  const refresh = useCallback(async () => {
    if (Date.now() < pauseUntil.current) return;
    try {
      const res = await fetch(`/api/spotify/state${devices ? "?devices=1" : ""}`, { cache: "no-store" });
      const body = (await res.json()) as SpotifyState;
      if (res.status === 429) pauseUntil.current = Date.now() + (body.retryAfter ?? 10) * 1000;
      setState((prev) =>
        body.error && prev?.playback !== undefined ? { ...prev, error: body.error } : body,
      );
      setFetchedAt(Date.now());
    } catch {
      // offline: keep the last state; the offline banner explains it
    }
  }, [devices]);

  useEffect(() => {
    if (!enabled) return;
    const tick = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    tick();
    const id = setInterval(tick, intervalSeconds * 1000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [enabled, intervalSeconds, refresh]);

  return { state, setState, fetchedAt, refresh };
}
