import "server-only";
import {
  mapArtistAlbums,
  mapArtistTracks,
  mapDevices,
  mapPlayback,
  mapPlaylists,
  mapSearch,
  type Device,
  type Playback,
  type PlaylistItem,
  type RawPlayback,
  type SearchResult,
} from "./map";
import { getAccessToken, invalidateAccessToken } from "./tokens";

const BASE = "https://api.spotify.com/v1";

type RawSearchPage = Parameters<typeof mapArtistTracks>[0][number];

export class SpotifyError extends Error {
  constructor(
    readonly status: number,
    readonly reason?: string,
    readonly retryAfter?: number,
  ) {
    super(`Spotify responded ${status}${reason ? ` (${reason})` : ""}`);
  }
}

/** Calls the Web API with the household token. Retries once after a 401 with a fresh token. */
async function call<T>(path: string, init: RequestInit = {}, retried = false): Promise<T | null> {
  const token = await getAccessToken({ force: retried });
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...init.headers },
    cache: "no-store",
  });
  if (res.status === 401 && !retried) {
    invalidateAccessToken();
    return call<T>(path, init, true);
  }
  if (!res.ok) {
    let reason: string | undefined;
    try {
      reason = ((await res.json()) as { error?: { reason?: string } }).error?.reason;
    } catch {
      // empty or non-JSON body
    }
    throw new SpotifyError(res.status, reason, Number(res.headers.get("retry-after")) || undefined);
  }
  // Commands (play, queue, …) may answer with an empty body or plain text (e.g. a snapshot id).
  if (!res.headers.get("content-type")?.includes("application/json")) return null;
  const text = await res.text();
  return text ? (JSON.parse(text) as T) : null;
}

const json = (body: unknown): RequestInit => ({ body: JSON.stringify(body) });
const withDevice = (path: string, deviceId?: string) =>
  deviceId ? `${path}${path.includes("?") ? "&" : "?"}device_id=${encodeURIComponent(deviceId)}` : path;

export async function getPlayback(): Promise<Playback | null> {
  return mapPlayback(await call<RawPlayback>("/me/player?additional_types=episode"));
}

export async function getDevices(): Promise<Device[]> {
  return mapDevices(await call("/me/player/devices"));
}

export async function play(options: { contextUri?: string; uris?: string[]; deviceId?: string } = {}) {
  const body = options.contextUri
    ? { context_uri: options.contextUri }
    : options.uris
      ? { uris: options.uris }
      : undefined;
  await call(withDevice("/me/player/play", options.deviceId), { method: "PUT", ...(body ? json(body) : {}) });
}

export const pause = () => call("/me/player/pause", { method: "PUT" });
export const next = () => call("/me/player/next", { method: "POST" });
export const previous = () => call("/me/player/previous", { method: "POST" });

export function setVolume(percent: number) {
  const v = Math.max(0, Math.min(100, Math.round(percent)));
  return call(`/me/player/volume?volume_percent=${v}`, { method: "PUT" });
}

export const setShuffle = (on: boolean) => call(`/me/player/shuffle?state=${on}`, { method: "PUT" });

export const transfer = (deviceId: string, playNow: boolean) =>
  call("/me/player", { method: "PUT", ...json({ device_ids: [deviceId], play: playNow }) });

export const addToQueue = (uri: string, deviceId?: string) =>
  call(withDevice(`/me/player/queue?uri=${encodeURIComponent(uri)}`, deviceId), { method: "POST" });

export async function getPlaylists(): Promise<PlaylistItem[]> {
  return mapPlaylists(await call("/me/playlists?limit=50"));
}

/**
 * Songs, artists, albums and playlists. No `market=from_token`: that needs the
 * `user-read-private` scope (403 "Insufficient client scope" without it).
 */
export async function search(query: string): Promise<SearchResult[]> {
  const q = encodeURIComponent(query.trim().slice(0, 100));
  return mapSearch(await call(`/search?q=${q}&type=artist,track,album,playlist&limit=5`));
}

export type ArtistDetails = { tracks: SearchResult[]; albums: SearchResult[] };

/**
 * An artist's songs and albums. `/artists/{id}/top-tracks` is forbidden for development-mode apps,
 * so songs come from `artist:"Name"` searches (Spotify returns ~5 per page; fetch a few pages).
 */
export async function artistDetails(artistId: string, name: string): Promise<ArtistDetails> {
  const q = encodeURIComponent(`artist:"${name.replaceAll('"', "").slice(0, 80)}"`);
  // Albums: max limit is 10 for this app ("Invalid limit" above). Search pages hold 2–5 songs each.
  const [albums, ...pages] = await Promise.allSettled([
    call(`/artists/${artistId}/albums?include_groups=album,single&limit=10`),
    ...[0, 5, 10, 15, 20, 25].map((offset) =>
      call<RawSearchPage>(`/search?q=${q}&type=track&limit=5&offset=${offset}`),
    ),
  ]);
  const okPages = pages.flatMap((p) => (p.status === "fulfilled" ? [p.value] : []));
  // Only fail if nothing at all came back; one failed page shouldn't hide the rest.
  if (albums.status === "rejected" && okPages.length === 0) throw albums.reason;
  return {
    tracks: mapArtistTracks(okPages, artistId),
    albums: albums.status === "fulfilled" ? mapArtistAlbums(albums.value as never) : [],
  };
}
