import { describe, expect, it } from "vitest";
import {
  mapArtistAlbums,
  mapArtistTracks,
  mapDevices,
  mapPlayback,
  mapPlaylists,
  mapSearch,
  pickImage,
  playerErrorMessage,
} from "./map";

const images = [
  { url: "big", width: 640 },
  { url: "mid", width: 300 },
  { url: "small", width: 64 },
];

describe("pickImage", () => {
  it("picks the smallest image that is wide enough", () => {
    expect(pickImage(images, 300)).toBe("mid");
    expect(pickImage(images, 60)).toBe("small");
    expect(pickImage(images, 1000)).toBe("big");
    expect(pickImage([], 60)).toBeNull();
  });
});

describe("mapPlayback", () => {
  it("maps a playing track", () => {
    const p = mapPlayback({
      is_playing: true,
      progress_ms: 1234,
      shuffle_state: true,
      device: { id: "d1", name: "Stue", type: "Speaker", is_active: true, volume_percent: 40 },
      item: {
        uri: "spotify:track:1",
        name: "Song",
        duration_ms: 200000,
        artists: [{ name: "A" }, { name: "B" }],
        album: { name: "Album", images },
      },
      context: { uri: "spotify:playlist:9", type: "playlist" },
    });
    expect(p).toEqual({
      playing: true,
      progressMs: 1234,
      shuffle: true,
      track: {
        uri: "spotify:track:1",
        title: "Song",
        artist: "A, B",
        album: "Album",
        imageUrl: "mid",
        durationMs: 200000,
      },
      device: { id: "d1", name: "Stue", type: "Speaker", active: true, volume: 40 },
      contextUri: "spotify:playlist:9",
    });
  });

  it("returns null when nothing is active (204)", () => {
    expect(mapPlayback(null)).toBeNull();
  });

  it("uses the show for podcast episodes", () => {
    const p = mapPlayback({
      is_playing: false,
      progress_ms: null,
      item: {
        type: "episode",
        uri: "spotify:episode:1",
        name: "Ep",
        duration_ms: 1,
        show: { name: "Pod", images },
      },
    });
    expect(p?.track?.artist).toBe("Pod");
    expect(p?.track?.imageUrl).toBe("mid");
    expect(p?.progressMs).toBe(0);
  });
});

describe("mapDevices", () => {
  it("skips devices without id or that are restricted", () => {
    const devices = mapDevices({
      devices: [
        { id: "a", name: "Telefon", type: "Smartphone", is_active: false, volume_percent: 50 },
        { id: null, name: "Ukjent", type: "Speaker", is_active: false, volume_percent: null },
        { id: "c", name: "TV", type: "TV", is_active: false, is_restricted: true, volume_percent: 10 },
      ],
    });
    expect(devices.map((d) => d.name)).toEqual(["Telefon"]);
  });
});

describe("mapPlaylists / mapSearch", () => {
  it("skips null entries Spotify sometimes returns", () => {
    expect(mapPlaylists({ items: [null, { uri: "u", name: "Mix", owner: { display_name: "Me" } }] })).toEqual(
      [{ uri: "u", name: "Mix", owner: "Me", imageUrl: null }],
    );
    const results = mapSearch({
      tracks: { items: [{ uri: "t", name: "T", duration_ms: 1, artists: [{ name: "X" }] }, null] },
      albums: { items: [null, { uri: "a", name: "Al", artists: [{ name: "Y" }] }] },
      playlists: { items: [null] },
    });
    expect(results.map((r) => [r.kind, r.title, r.subtitle])).toEqual([
      ["track", "T", "X"],
      ["album", "Al", "Album · Y"],
    ]);
  });
});

describe("playerErrorMessage", () => {
  it("explains the common player errors in Norwegian", () => {
    expect(playerErrorMessage(403, "PREMIUM_REQUIRED")).toMatch(/Premium/);
    expect(playerErrorMessage(404, "NO_ACTIVE_DEVICE")).toMatch(/Ingen aktiv enhet/);
  });
});

describe("artists in search", () => {
  it("lists artists first", () => {
    const results = mapSearch({
      tracks: { items: [{ uri: "t", name: "Song", duration_ms: 1, artists: [{ name: "A" }] }] },
      artists: { items: [{ uri: "spotify:artist:a1", id: "a1", name: "Adele", images }] },
    });
    expect(results.map((r) => [r.kind, r.title, r.subtitle])).toEqual([
      ["artist", "Adele", "Artist"],
      ["track", "Song", "A"],
    ]);
  });
});

describe("mapArtistTracks", () => {
  const track = (uri: string, name: string, ids: string[]) => ({
    uri,
    name,
    duration_ms: 1,
    artists: ids.map((id) => ({ id, name: id })),
  });
  it("keeps only the artist's songs, merges pages and drops duplicates", () => {
    const pages = [
      { tracks: { items: [track("1", "Hello", ["a1"]), track("2", "Other", ["b2"])] } },
      { tracks: { items: [track("3", "hello", ["a1"]), track("4", "Skyfall", ["a1", "c3"]), null] } },
    ];
    expect(mapArtistTracks(pages, "a1").map((t) => t.title)).toEqual(["Hello", "Skyfall"]);
  });
  it("stops at max", () => {
    const pages = [{ tracks: { items: [track("1", "A", ["a1"]), track("2", "B", ["a1"])] } }];
    expect(mapArtistTracks(pages, "a1", 1)).toHaveLength(1);
  });
});

describe("mapArtistAlbums", () => {
  it("sorts newest first and shows the year", () => {
    const albums = mapArtistAlbums({
      items: [
        { uri: "old", name: "19", release_date: "2008-01-28" },
        null,
        { uri: "new", name: "30", release_date: "2021-11-19" },
      ],
    });
    expect(albums.map((a) => [a.title, a.subtitle])).toEqual([
      ["30", "Album · 2021"],
      ["19", "Album · 2008"],
    ]);
  });
});
