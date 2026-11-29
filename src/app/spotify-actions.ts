"use server";

import { headers } from "next/headers";
import { getAdmin } from "@/lib/access/auth";
import * as spotify from "@/lib/spotify/api";
import { playerErrorMessage, type PlaylistItem, type SearchResult } from "@/lib/spotify/map";
import { disconnect, SpotifyNotConnected } from "@/lib/spotify/tokens";

/**
 * Spotify controls as Server Actions (POST, origin-checked by Next). proxy.ts already requires an
 * approved device or a signed-in user; disconnecting additionally requires an admin. Each returns a short Norwegian error instead of throwing.
 */
export type ActionResult<T = null> = { ok: true; data: T } | { ok: false; message: string };

async function run<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (error) {
    if (error instanceof SpotifyNotConnected) return { ok: false, message: "Spotify er ikke koblet til." };
    if (error instanceof spotify.SpotifyError) {
      return { ok: false, message: playerErrorMessage(error.status, error.reason) };
    }
    console.error("Spotify action failed", error instanceof Error ? error.message : "unknown error");
    return { ok: false, message: "Fikk ikke kontakt med Spotify." };
  }
}

const isSpotifyUri = (uri: string) =>
  /^spotify:(track|album|playlist|episode|artist):[A-Za-z0-9]+$/.test(uri);
const ok = async () => null;

export async function togglePlay(playing: boolean, deviceId?: string) {
  return run(() => (playing ? spotify.pause() : spotify.play({ deviceId })).then(ok));
}
export async function skipNext() {
  return run(() => spotify.next().then(ok));
}
export async function skipPrevious() {
  return run(() => spotify.previous().then(ok));
}
export async function setVolume(percent: number) {
  return run(() => spotify.setVolume(percent).then(ok));
}
export async function setShuffle(on: boolean) {
  return run(() => spotify.setShuffle(on).then(ok));
}
export async function transferTo(deviceId: string, playNow: boolean) {
  return run(() => spotify.transfer(deviceId, playNow).then(ok));
}

/** Play a track (alone), or an album/playlist (as context). */
export async function playUri(uri: string, deviceId?: string) {
  if (!isSpotifyUri(uri)) return { ok: false, message: "Ugyldig valg." } as const;
  const isTrack = uri.startsWith("spotify:track:") || uri.startsWith("spotify:episode:");
  return run(() =>
    spotify.play(isTrack ? { uris: [uri], deviceId } : { contextUri: uri, deviceId }).then(ok),
  );
}

export async function queueUri(uri: string, deviceId?: string) {
  if (!isSpotifyUri(uri)) return { ok: false, message: "Ugyldig valg." } as const;
  return run(() => spotify.addToQueue(uri, deviceId).then(ok));
}

export async function listPlaylists(): Promise<ActionResult<PlaylistItem[]>> {
  return run(() => spotify.getPlaylists());
}

export async function searchSpotify(query: string): Promise<ActionResult<SearchResult[]>> {
  if (query.trim().length < 2) return { ok: true, data: [] };
  return run(() => spotify.search(query));
}

/** Songs and albums for an artist from the search results. */
export async function artistDetails(
  artistUri: string,
  name: string,
): Promise<ActionResult<spotify.ArtistDetails>> {
  const id = /^spotify:artist:([A-Za-z0-9]+)$/.exec(artistUri)?.[1];
  if (!id) return { ok: false, message: "Ugyldig artist." };
  return run(() => spotify.artistDetails(id, name));
}

export async function disconnectSpotify(): Promise<ActionResult> {
  if (!(await getAdmin(await headers())))
    return { ok: false, message: "Bare administrator kan koble fra Spotify." };
  return run(() => disconnect().then(ok));
}
