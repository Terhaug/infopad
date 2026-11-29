import { describe, expect, it } from "vitest";
import { mapDevices, mapPlayback, mapPlaylists, mapSearch, pickImage, playerErrorMessage } from "./map";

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
