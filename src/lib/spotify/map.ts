/**
 * Spotify Web API responses → the small shapes the UI needs. Pure functions (tested).
 * Only fields we use are typed; Spotify sends much more.
 */

type RawImage = { url: string; width?: number | null };
type RawArtist = { name: string; id?: string };
type RawTrack = {
  type?: string;
  uri: string;
  name: string;
  duration_ms: number;
  artists?: RawArtist[];
  album?: { name: string; images?: RawImage[] };
  // podcast episodes
  show?: { name: string; images?: RawImage[] };
  images?: RawImage[];
};
type RawDevice = {
  id: string | null;
  name: string;
  type: string;
  is_active: boolean;
  is_restricted?: boolean;
  volume_percent: number | null;
  supports_volume?: boolean;
};

export type RawPlayback = {
  is_playing: boolean;
  progress_ms: number | null;
  shuffle_state?: boolean;
  repeat_state?: string;
  device?: RawDevice | null;
  item?: RawTrack | null;
  context?: { uri: string; type: string } | null;
};

export type Device = {
  id: string;
  name: string;
  type: string;
  active: boolean;
  volume: number | null;
};

export type NowPlaying = {
  uri: string;
  title: string;
  artist: string;
  album: string;
  imageUrl: string | null;
  durationMs: number;
};

export type Playback = {
  playing: boolean;
  progressMs: number;
  shuffle: boolean;
  track: NowPlaying | null;
  device: Device | null;
  contextUri: string | null;
};

/** Smallest image that is at least `min` px wide (Spotify lists them largest first). */
export function pickImage(images: RawImage[] | undefined, min = 300): string | null {
  if (!images?.length) return null;
  const sorted = [...images].sort((a, b) => (a.width ?? 0) - (b.width ?? 0));
  return (sorted.find((i) => (i.width ?? 0) >= min) ?? sorted[sorted.length - 1]).url;
}

export function mapDevice(raw: RawDevice | null | undefined): Device | null {
  if (!raw?.id || raw.is_restricted) return null;
  return { id: raw.id, name: raw.name, type: raw.type, active: raw.is_active, volume: raw.volume_percent };
}

export function mapTrack(raw: RawTrack | null | undefined): NowPlaying | null {
  if (!raw) return null;
  const episode = raw.type === "episode";
  return {
    uri: raw.uri,
    title: raw.name,
    artist: episode ? (raw.show?.name ?? "") : (raw.artists ?? []).map((a) => a.name).join(", "),
    album: episode ? "" : (raw.album?.name ?? ""),
    imageUrl: pickImage(episode ? (raw.images ?? raw.show?.images) : raw.album?.images),
    durationMs: raw.duration_ms,
  };
}

/** `GET /me/player` returns 204 (null here) when nothing is active. */
export function mapPlayback(raw: RawPlayback | null): Playback | null {
  if (!raw) return null;
  return {
    playing: raw.is_playing,
    progressMs: raw.progress_ms ?? 0,
    shuffle: raw.shuffle_state ?? false,
    track: mapTrack(raw.item),
    device: mapDevice(raw.device),
    contextUri: raw.context?.uri ?? null,
  };
}

export function mapDevices(raw: { devices?: RawDevice[] } | null): Device[] {
  return (raw?.devices ?? []).map(mapDevice).filter((d): d is Device => d !== null);
}

export type PlaylistItem = { uri: string; name: string; owner: string; imageUrl: string | null };

type RawPlaylist = {
  uri: string;
  name: string;
  owner?: { display_name?: string | null };
  images?: RawImage[] | null;
};

/** Spotify sometimes returns `null` entries in playlist lists and search results: skip them. */
export function mapPlaylists(raw: { items?: (RawPlaylist | null)[] } | null): PlaylistItem[] {
  return (raw?.items ?? [])
    .filter((p): p is RawPlaylist => p !== null)
    .map((p) => ({
      uri: p.uri,
      name: p.name,
      owner: p.owner?.display_name ?? "",
      imageUrl: pickImage(p.images ?? undefined, 60),
    }));
}

export type SearchResult = {
  kind: "track" | "album" | "playlist" | "artist";
  uri: string;
  title: string;
  subtitle: string;
  imageUrl: string | null;
};

type RawArtistFull = { uri: string; id: string; name: string; images?: RawImage[] };
type RawAlbum = {
  uri: string;
  name: string;
  artists?: RawArtist[];
  images?: RawImage[];
  release_date?: string;
};

type RawSearch = {
  tracks?: { items?: (RawTrack | null)[] };
  artists?: { items?: (RawArtistFull | null)[] };
  albums?: { items?: ({ uri: string; name: string; artists?: RawArtist[]; images?: RawImage[] } | null)[] };
  playlists?: { items?: (RawPlaylist | null)[] };
};

const trackResult = (t: RawTrack): SearchResult => ({
  kind: "track",
  uri: t.uri,
  title: t.name,
  subtitle: (t.artists ?? []).map((a) => a.name).join(", "),
  imageUrl: pickImage(t.album?.images, 60),
});

/** Search results: artists first (what people usually mean), then songs, albums, playlists. */
export function mapSearch(raw: RawSearch | null): SearchResult[] {
  const artists = (raw?.artists?.items ?? []).flatMap((a): SearchResult[] =>
    a
      ? [{ kind: "artist", uri: a.uri, title: a.name, subtitle: "Artist", imageUrl: pickImage(a.images, 60) }]
      : [],
  );
  const tracks = (raw?.tracks?.items ?? []).flatMap((t): SearchResult[] => (t ? [trackResult(t)] : []));
  const albums = (raw?.albums?.items ?? []).flatMap((a): SearchResult[] =>
    a
      ? [
          {
            kind: "album",
            uri: a.uri,
            title: a.name,
            subtitle: `Album · ${(a.artists ?? []).map((x) => x.name).join(", ")}`,
            imageUrl: pickImage(a.images, 60),
          },
        ]
      : [],
  );
  const playlists = mapPlaylists({ items: raw?.playlists?.items }).map((p): SearchResult => ({
    kind: "playlist",
    uri: p.uri,
    title: p.name,
    subtitle: `Spilleliste${p.owner ? ` · ${p.owner}` : ""}`,
    imageUrl: p.imageUrl,
  }));
  return [...artists, ...tracks, ...albums, ...playlists];
}

/**
 * Songs by one artist from `artist:"Name"` searches (Spotify blocks /artists/{id}/top-tracks for
 * development-mode apps). Several pages are merged; keeps only tracks that credit this artist,
 * without duplicates (same song on album + single counts once by name).
 */
export function mapArtistTracks(pages: (RawSearch | null)[], artistId: string, max = 20): SearchResult[] {
  const seen = new Set<string>();
  const out: SearchResult[] = [];
  for (const page of pages) {
    for (const t of page?.tracks?.items ?? []) {
      if (!t || !(t.artists ?? []).some((a) => a.id === artistId)) continue;
      const key = t.name.toLocaleLowerCase("nb-NO");
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(trackResult(t));
      if (out.length >= max) return out;
    }
  }
  return out;
}

/** An artist's albums and singles, newest first. */
export function mapArtistAlbums(raw: { items?: (RawAlbum | null)[] } | null): SearchResult[] {
  return (raw?.items ?? [])
    .filter((a): a is RawAlbum => a !== null)
    .sort((a, b) => (b.release_date ?? "").localeCompare(a.release_date ?? ""))
    .map((a) => ({
      kind: "album",
      uri: a.uri,
      title: a.name,
      subtitle: a.release_date ? `Album · ${a.release_date.slice(0, 4)}` : "Album",
      imageUrl: pickImage(a.images, 60),
    }));
}

/** Norwegian message for Spotify's player error reasons. */
export function playerErrorMessage(status: number, reason: string | undefined): string {
  if (reason === "PREMIUM_REQUIRED") return "Dette krever Spotify Premium.";
  if (reason === "NO_ACTIVE_DEVICE" || status === 404)
    return "Ingen aktiv enhet. Start Spotify på en enhet først.";
  if (status === 429) return "Spotify ber oss vente litt. Prøv igjen om et øyeblikk.";
  if (status === 401) return "Spotify-tilkoblingen må fornyes. Koble til på nytt.";
  return "Spotify svarte ikke som forventet. Prøv igjen.";
}
