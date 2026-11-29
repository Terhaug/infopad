"use client";

import {
  Laptop,
  ListMusic,
  ListPlus,
  Maximize2,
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
  X,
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
import { ControlCard } from "@/components/controls/control-card";
import { SPOTIFY } from "@/config/infopad";
import type { Device, NowPlaying, PlaylistItem, SearchResult } from "@/lib/spotify/map";
import { cn } from "@/lib/utils";
import { useSpotifyState } from "./use-spotify-state";

const tick = (cb: () => void) => {
  const id = setInterval(cb, 1000);
  return () => clearInterval(id);
};
// The snapshot must stay identical between reads (React compares it), so round to whole seconds.
// A raw Date.now() changes every millisecond and makes React re-render in an endless loop.
const nowSecond = () => Math.floor(Date.now() / 1000) * 1000;
const useNow = () => useSyncExternalStore(tick, nowSecond, () => 0);

function formatMs(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

const iconButton =
  "flex items-center justify-center rounded-full transition-colors duration-300 active:scale-95 disabled:opacity-40";

export type SpotifyStatus = "connected" | "disconnected" | "error";

/**
 * Music widget on the Kontroller tab. Compact: a simple player (tap to expand). Expanded: full
 * player + devices (left) and playlists/search (right), with "Lukk" to go back.
 * One polling state for both views, so expanding never reloads anything.
 */
export function MusicWidget({
  status,
  notice,
  expanded,
  onExpand,
  onCollapse,
}: {
  status: SpotifyStatus;
  notice?: string;
  expanded: boolean;
  onExpand: () => void;
  onCollapse: () => void;
}) {
  const { state, setState, fetchedAt, refresh } = useSpotifyState({
    intervalSeconds: SPOTIFY.pollSeconds,
    // Always: the compact player needs a device to start playback on when nothing is active.
    devices: true,
    enabled: status === "connected",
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

  const title = "Musikk";
  if (status === "error") {
    return (
      <ControlCard title={title}>
        <p className="text-lg text-destructive">Fant ikke Spotify-oppsettet (database).</p>
      </ControlCard>
    );
  }
  if (status === "disconnected" || state?.connected === false) {
    return (
      <ControlCard title={title}>
        <ConnectPrompt message={message ?? undefined} />
      </ControlCard>
    );
  }
  if (!state) {
    return (
      <ControlCard title={title}>
        <div className="flex-1 animate-pulse rounded-lg bg-secondary/60" />
      </ControlCard>
    );
  }

  const playback = state.playback ?? null;
  const devices = state.devices ?? [];
  const track = playback?.track ?? null;
  const activeDevice = playback?.device ?? devices.find((d) => d.active) ?? null;
  const targetDevice = activeDevice?.id ?? devices[0]?.id;
  const playing = playback?.playing ?? false;
  const progress = track
    ? Math.min(track.durationMs, (playback?.progressMs ?? 0) + (playing && now ? now - fetchedAt : 0))
    : 0;
  const status_ = message ?? state.error ?? "";

  const onTogglePlay = () => {
    setState((s) => (s?.playback ? { ...s, playback: { ...s.playback, playing: !playing } } : s));
    act(() => togglePlay(playing, playback ? undefined : targetDevice));
  };

  if (!expanded) {
    return (
      <ControlCard
        title={title}
        action={
          <button
            type="button"
            onClick={onExpand}
            className="flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-sm text-muted-foreground"
          >
            <Maximize2 className="size-3.5" aria-hidden /> Spillelister og søk
          </button>
        }
      >
        {/* The whole player area opens the expanded view; the buttons inside don't. */}
        <div
          role="button"
          tabIndex={0}
          onClick={onExpand}
          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onExpand()}
          aria-label="Åpne musikkspilleren"
          className="flex min-h-0 flex-1 cursor-pointer items-center gap-5 landscape:flex-col landscape:justify-center landscape:text-center"
        >
          <Cover url={track?.imageUrl ?? null} size="compact" />
          <div className="flex min-w-0 flex-1 flex-col gap-3 landscape:w-full landscape:flex-none landscape:items-center">
            <TrackText track={track} />
            {track && <Progress progress={progress} duration={track.durationMs} />}
            <div className="flex items-center gap-4" onClick={(e) => e.stopPropagation()}>
              <RoundButton label="Forrige" disabled={!playback || pending} onClick={() => act(skipPrevious)}>
                <SkipBack className="size-6" />
              </RoundButton>
              <RoundButton
                label={playing ? "Pause" : "Spill"}
                primary
                disabled={pending || (!playback && !targetDevice)}
                onClick={onTogglePlay}
              >
                {playing ? <Pause className="size-8" /> : <Play className="size-8 translate-x-0.5" />}
              </RoundButton>
              <RoundButton label="Neste" disabled={!playback || pending} onClick={() => act(skipNext)}>
                <SkipForward className="size-6" />
              </RoundButton>
            </div>
            {activeDevice && (
              <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Speaker className="size-4" aria-hidden /> {activeDevice.name}
              </span>
            )}
            {status_ && (
              <p className="text-sm text-alert" role="status">
                {status_}
              </p>
            )}
          </div>
        </div>
      </ControlCard>
    );
  }

  return (
    <ControlCard
      title={title}
      action={
        <button
          type="button"
          onClick={onCollapse}
          className="flex items-center gap-2 rounded-full bg-foreground px-4 py-2 text-base text-background"
        >
          <X className="size-4" aria-hidden /> Lukk
        </button>
      }
    >
      <div className="grid min-h-0 flex-1 gap-4 portrait:grid-rows-[auto_minmax(0,1fr)] landscape:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex min-h-0 flex-col gap-4">
          <div className="flex min-h-0 items-center gap-5 landscape:flex-1 landscape:flex-col landscape:justify-center landscape:text-center">
            <Cover url={track?.imageUrl ?? null} size="large" />
            <TrackText track={track} />
          </div>
          {track && <Progress progress={progress} duration={track.durationMs} />}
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
            <RoundButton label="Forrige" disabled={!playback || pending} onClick={() => act(skipPrevious)}>
              <SkipBack className="size-6" />
            </RoundButton>
            <RoundButton
              label={playing ? "Pause" : "Spill"}
              primary
              disabled={pending || (!playback && !targetDevice)}
              onClick={onTogglePlay}
            >
              {playing ? <Pause className="size-8" /> : <Play className="size-8 translate-x-0.5" />}
            </RoundButton>
            <RoundButton label="Neste" disabled={!playback || pending} onClick={() => act(skipNext)}>
              <SkipForward className="size-6" />
            </RoundButton>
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
            {status_}
          </p>
        </div>
        <Browse deviceId={targetDevice} act={act} />
      </div>
    </ControlCard>
  );
}

function TrackText({ track }: { track: NowPlaying | null }) {
  return (
    <div className="flex w-full min-w-0 flex-col gap-1">
      <span className="truncate text-2xl font-medium">{track?.title ?? "Ingenting spilles"}</span>
      <span className="truncate text-lg text-muted-foreground">
        {track ? [track.artist, track.album].filter(Boolean).join(" · ") : "Velg en spilleliste eller søk"}
      </span>
    </div>
  );
}

function Progress({ progress, duration }: { progress: number; duration: number }) {
  return (
    <div className="flex w-full flex-col gap-1">
      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-sage transition-[width] duration-1000 ease-linear"
          style={{ width: `${(progress / duration) * 100}%` }}
        />
      </div>
      <div className="flex justify-between text-sm text-muted-foreground tabular-nums">
        <span>{formatMs(progress)}</span>
        <span>{formatMs(duration)}</span>
      </div>
    </div>
  );
}

function RoundButton({
  label,
  primary = false,
  disabled,
  onClick,
  children,
}: {
  label: string;
  primary?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(iconButton, primary ? "size-18 bg-foreground text-background" : "size-14 bg-secondary")}
    >
      {children}
    </button>
  );
}

function Cover({ url, size }: { url: string | null; size: "compact" | "large" }) {
  return (
    <div
      className={cn(
        "relative aspect-square shrink-0 overflow-hidden rounded-xl bg-muted",
        size === "compact" ? "portrait:size-28 landscape:size-32" : "portrait:size-32 landscape:size-44",
      )}
    >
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
    <div className="flex min-h-0 flex-col gap-3 rounded-lg bg-secondary/40 p-3">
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
    </div>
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

function ConnectPrompt({ message }: { message?: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
      <ListMusic className="size-10 text-sage" aria-hidden />
      <p className="text-xl">Spotify er ikke koblet til</p>
      <p className="text-base text-muted-foreground">Logg inn med husstandens Spotify-konto én gang.</p>
      {message && <p className="text-base text-alert">{message}</p>}
      {/* A plain link: the login route redirects to Spotify (a full page navigation). */}
      <a href="/api/spotify/login" className="rounded-full bg-sage px-6 py-3 text-lg text-badge-foreground">
        Koble til Spotify
      </a>
    </div>
  );
}
