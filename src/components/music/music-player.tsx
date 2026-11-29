"use client";

import {
  Laptop,
  ListMusic,
  ListPlus,
  Pause,
  Play,
  Search,
  Shuffle,
  SkipBack,
  SkipForward,
  Smartphone,
  Speaker,
  Tv,
  Volume2,
} from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore, useTransition, type ReactNode } from "react";
import {
  disconnectSpotify,
  listPlaylists,
  playUri,
  queueUri,
  searchSpotify,
  setShuffle,
  setVolume,
  skipNext,
  skipPrevious,
  togglePlay,
  transferTo,
  type ActionResult,
} from "@/app/spotify-actions";
import { Card, CardContent } from "@/components/ui/card";
import { SPOTIFY } from "@/config/infopad";
import type { Device, PlaylistItem, SearchResult } from "@/lib/spotify/map";
import { cn } from "@/lib/utils";
import { useSpotifyState } from "./use-spotify-state";

const tick = (cb: () => void) => {
  const id = setInterval(cb, 1000);
  return () => clearInterval(id);
};
const useNow = () => useSyncExternalStore(tick, Date.now, () => 0);

function formatMs(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

const iconButton =
  "flex items-center justify-center rounded-full transition-colors duration-300 active:scale-95 disabled:opacity-40";

/** Musikk tab: now playing + controls (left), playlists and search (right). */
export function MusicPlayer({ notice }: { notice?: string }) {
  const { state, setState, fetchedAt, refresh } = useSpotifyState({
    intervalSeconds: SPOTIFY.pollSeconds,
    devices: true,
  });
  const [message, setMessage] = useState<string | null>(notice ?? null);
  const [pending, startTransition] = useTransition();
  const now = useNow();

  useEffect(() => {
    if (!message) return;
    const id = setTimeout(() => setMessage(null), 6000);
    return () => clearTimeout(id);
  }, [message]);

  const act = (fn: () => Promise<ActionResult<unknown>>) =>
    startTransition(async () => {
      const result = await fn();
      if (!result.ok) setMessage(result.message);
      // Spotify needs a moment before the new state shows up in /me/player.
      setTimeout(() => void refresh(), 500);
    });

  if (!state) return <MusicSkeleton />;
  if (!state.connected) return <ConnectCard />;

  const playback = state.playback ?? null;
  const devices = state.devices ?? [];
  const track = playback?.track ?? null;
  const activeDevice = playback?.device ?? devices.find((d) => d.active) ?? null;
  const targetDevice = activeDevice?.id ?? devices[0]?.id;
  const playing = playback?.playing ?? false;
  const progress = track
    ? Math.min(track.durationMs, (playback?.progressMs ?? 0) + (playing && now ? now - fetchedAt : 0))
    : 0;

  return (
    <div className="grid h-full min-h-0 gap-4 portrait:grid-rows-[auto_minmax(0,1fr)] landscape:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Card className="min-h-0 py-5">
        <CardContent className="flex h-full min-h-0 flex-col gap-4 px-5">
          <div className="flex min-h-0 items-center gap-5 landscape:flex-1 landscape:flex-col landscape:justify-center landscape:text-center">
            <Cover url={track?.imageUrl ?? null} />
            <div className="flex w-full min-w-0 flex-col gap-1">
              <span className="truncate text-2xl font-medium">{track?.title ?? "Ingenting spilles"}</span>
              <span className="truncate text-lg text-muted-foreground">
                {track
                  ? [track.artist, track.album].filter(Boolean).join(" · ")
                  : "Velg en spilleliste eller søk"}
              </span>
            </div>
          </div>

          {track && (
            <div className="flex flex-col gap-1">
              <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-sage transition-[width] duration-1000 ease-linear"
                  style={{ width: `${(progress / track.durationMs) * 100}%` }}
                />
              </div>
              <div className="flex justify-between text-sm text-muted-foreground tabular-nums">
                <span>{formatMs(progress)}</span>
                <span>{formatMs(track.durationMs)}</span>
              </div>
            </div>
          )}

          <div className="flex items-center justify-center gap-4">
            <button
              type="button"
              aria-label={playback?.shuffle ? "Slå av tilfeldig rekkefølge" : "Slå på tilfeldig rekkefølge"}
              aria-pressed={playback?.shuffle ?? false}
              disabled={!playback || pending}
              onClick={() => {
                setState((s) =>
                  s?.playback ? { ...s, playback: { ...s.playback, shuffle: !s.playback.shuffle } } : s,
                );
                act(() => setShuffle(!playback?.shuffle));
              }}
              className={cn(iconButton, "size-12", playback?.shuffle ? "text-sage" : "text-muted-foreground")}
            >
              <Shuffle className="size-6" />
            </button>
            <button
              type="button"
              aria-label="Forrige"
              disabled={!playback || pending}
              onClick={() => act(skipPrevious)}
              className={cn(iconButton, "size-14 bg-secondary")}
            >
              <SkipBack className="size-6" />
            </button>
            <button
              type="button"
              aria-label={playing ? "Pause" : "Spill"}
              disabled={pending || (!playback && !targetDevice)}
              onClick={() => {
                setState((s) => (s?.playback ? { ...s, playback: { ...s.playback, playing: !playing } } : s));
                act(() => togglePlay(playing, playback ? undefined : targetDevice));
              }}
              className={cn(iconButton, "size-18 bg-foreground text-background")}
            >
              {playing ? <Pause className="size-8" /> : <Play className="size-8 translate-x-0.5" />}
            </button>
            <button
              type="button"
              aria-label="Neste"
              disabled={!playback || pending}
              onClick={() => act(skipNext)}
              className={cn(iconButton, "size-14 bg-secondary")}
            >
              <SkipForward className="size-6" />
            </button>
            <div className="size-12" aria-hidden />
          </div>

          <VolumeSlider
            key={activeDevice?.id ?? "none"}
            initial={activeDevice?.volume ?? null}
            onCommit={(v) => act(() => setVolume(v))}
          />

          <DevicePicker
            devices={devices}
            activeId={activeDevice?.id ?? null}
            onPick={(id) => act(() => transferTo(id, playing))}
          />

          <p className="min-h-6 text-center text-base text-alert" role="status">
            {message ?? state.error ?? ""}
          </p>
        </CardContent>
      </Card>

      <Browse deviceId={targetDevice} act={act} />
    </div>
  );
}

function Cover({ url }: { url: string | null }) {
  return (
    <div className="relative aspect-square shrink-0 overflow-hidden rounded-xl bg-muted portrait:size-32 landscape:size-44">
      {url ? (
        <Image src={url} alt="" fill unoptimized className="object-cover" sizes="300px" />
      ) : (
        <ListMusic className="absolute inset-0 m-auto size-12 text-muted-foreground" aria-hidden />
      )}
    </div>
  );
}

function VolumeSlider({ initial, onCommit }: { initial: number | null; onCommit: (v: number) => void }) {
  const [value, setValue] = useState(initial ?? 50);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  if (initial === null) return null;
  return (
    <label className="flex items-center gap-3 text-muted-foreground">
      <Volume2 className="size-5 shrink-0" aria-hidden />
      <span className="sr-only">Volum</span>
      <input
        type="range"
        min={0}
        max={100}
        value={value}
        onChange={(e) => {
          const v = Number(e.target.value);
          setValue(v);
          if (timer.current) clearTimeout(timer.current);
          timer.current = setTimeout(() => onCommit(v), 350);
        }}
        className="h-2 w-full cursor-pointer accent-sage"
      />
      <span className="w-10 text-right text-sm tabular-nums">{value}</span>
    </label>
  );
}

const deviceIcon = (type: string) =>
  type === "Smartphone" ? Smartphone : type === "Computer" ? Laptop : type === "TV" ? Tv : Speaker;

function DevicePicker({
  devices,
  activeId,
  onPick,
}: {
  devices: Device[];
  activeId: string | null;
  onPick: (id: string) => void;
}) {
  if (devices.length === 0) {
    return (
      <p className="text-center text-base text-muted-foreground">
        Ingen enheter funnet. Åpne Spotify på en enhet.
      </p>
    );
  }
  return (
    <div className="flex flex-wrap justify-center gap-2" aria-label="Spill på">
      {devices.map((d) => {
        const Icon = deviceIcon(d.type);
        const active = d.id === activeId;
        return (
          <button
            key={d.id}
            type="button"
            onClick={() => !active && onPick(d.id)}
            aria-pressed={active}
            className={cn(
              "flex items-center gap-2 rounded-full px-4 py-2 text-base transition-colors duration-300",
              active ? "bg-sage text-badge-foreground" : "bg-secondary text-muted-foreground",
            )}
          >
            <Icon className="size-4" aria-hidden />
            {d.name}
          </button>
        );
      })}
    </div>
  );
}

function Browse({
  deviceId,
  act,
}: {
  deviceId: string | undefined;
  act: (fn: () => Promise<ActionResult<unknown>>) => void;
}) {
  const [tab, setTab] = useState<"playlists" | "search">("playlists");
  const [playlists, setPlaylists] = useState<PlaylistItem[] | null>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);

  useEffect(() => {
    let alive = true;
    void listPlaylists().then((r) => alive && setPlaylists(r.ok ? r.data : []));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (query.trim().length < 2) return;
    const id = setTimeout(async () => {
      setSearching(true);
      const r = await searchSpotify(query);
      setResults(r.ok ? r.data : []);
      setSearching(false);
    }, 450);
    return () => clearTimeout(id);
  }, [query]);

  const rows: Row[] =
    tab === "playlists"
      ? (playlists ?? []).map((p) => ({
          uri: p.uri,
          title: p.name,
          subtitle: p.owner,
          imageUrl: p.imageUrl,
          queue: false,
        }))
      : query.trim().length < 2
        ? []
        : results.map((r) => ({ ...r, queue: r.kind === "track" }));

  return (
    <Card className="min-h-0 py-4">
      <CardContent className="flex h-full min-h-0 flex-col gap-3 px-5">
        <div className="flex gap-2">
          <TabButton active={tab === "playlists"} onClick={() => setTab("playlists")}>
            <ListMusic className="size-4" /> Spillelister
          </TabButton>
          <TabButton active={tab === "search"} onClick={() => setTab("search")}>
            <Search className="size-4" /> Søk
          </TabButton>
        </div>

        {tab === "search" && (
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Sang, album eller spilleliste"
            aria-label="Søk i Spotify"
            className="h-12 rounded-full bg-secondary px-5 text-lg outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
          />
        )}

        <ul className="-mx-2 min-h-0 flex-1 overflow-y-auto">
          {tab === "playlists" && playlists === null && (
            <li className="px-2 text-muted-foreground">Henter …</li>
          )}
          {tab === "playlists" && playlists?.length === 0 && (
            <li className="px-2 text-muted-foreground">Fant ingen spillelister.</li>
          )}
          {tab === "search" && searching && <li className="px-2 text-muted-foreground">Søker …</li>}
          {rows.map((row) => (
            <ResultRow
              key={row.uri}
              row={row}
              onPlay={() => act(() => playUri(row.uri, deviceId))}
              onQueue={row.queue ? () => act(() => queueUri(row.uri, deviceId)) : undefined}
            />
          ))}
        </ul>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => {
              if (!confirmDisconnect) return setConfirmDisconnect(true);
              act(disconnectSpotify);
            }}
            onBlur={() => setConfirmDisconnect(false)}
            className="text-sm text-muted-foreground underline-offset-4 hover:underline"
          >
            {confirmDisconnect ? "Trykk igjen for å koble fra Spotify" : "Koble fra Spotify"}
          </button>
        </div>
      </CardContent>
    </Card>
  );
}

type Row = { uri: string; title: string; subtitle: string; imageUrl: string | null; queue: boolean };

function ResultRow({ row, onPlay, onQueue }: { row: Row; onPlay: () => void; onQueue?: () => void }) {
  return (
    <li className="flex items-center gap-3 rounded-lg px-2 py-1.5">
      <button type="button" onClick={onPlay} className="flex min-w-0 flex-1 items-center gap-3 text-left">
        <span className="relative size-12 shrink-0 overflow-hidden rounded-md bg-muted">
          {row.imageUrl && (
            <Image src={row.imageUrl} alt="" fill unoptimized className="object-cover" sizes="48px" />
          )}
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-lg">{row.title}</span>
          {row.subtitle && <span className="truncate text-sm text-muted-foreground">{row.subtitle}</span>}
        </span>
      </button>
      {onQueue && (
        <button
          type="button"
          onClick={onQueue}
          aria-label={`Legg ${row.title} i kø`}
          className={cn(iconButton, "size-11 text-muted-foreground")}
        >
          <ListPlus className="size-5" />
        </button>
      )}
      <button
        type="button"
        onClick={onPlay}
        aria-label={`Spill ${row.title}`}
        className={cn(iconButton, "size-11 bg-secondary")}
      >
        <Play className="size-5 translate-x-px" />
      </button>
    </li>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex items-center gap-2 rounded-lg px-4 py-2 text-lg",
        active ? "bg-secondary text-secondary-foreground" : "text-muted-foreground",
      )}
    >
      {children}
    </button>
  );
}

export function ConnectCard({ message }: { message?: string }) {
  return (
    <Card className="mx-auto mt-10 max-w-xl py-8">
      <CardContent className="flex flex-col items-center gap-4 px-8 text-center">
        <ListMusic className="size-10 text-sage" aria-hidden />
        <p className="text-2xl">Spotify er ikke koblet til</p>
        <p className="text-lg text-muted-foreground">
          Logg inn med Spotify-kontoen til husstanden én gang. InfoPad husker tilkoblingen.
        </p>
        {message && <p className="text-base text-alert">{message}</p>}
        {/* A plain link: the login route redirects to Spotify (a full page navigation). */}
        <a href="/api/spotify/login" className="rounded-full bg-sage px-6 py-3 text-lg text-badge-foreground">
          Koble til Spotify
        </a>
      </CardContent>
    </Card>
  );
}

export function MusicSkeleton() {
  return (
    <div className="grid h-full gap-4 landscape:grid-cols-2">
      <div className="animate-pulse rounded-lg bg-card/70" />
      <div className="animate-pulse rounded-lg bg-card/70" />
    </div>
  );
}
