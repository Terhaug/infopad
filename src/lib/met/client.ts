import "server-only";
import { PLACES, REFRESH } from "@/config/infopad";
import { cachedFetch } from "@/lib/cached-fetch";
import { homeLocation, metUserAgent, roundCoord } from "@/lib/env";
import type { RawForecast } from "./forecast";
import type { RawNowcast } from "./nowcast";
import type { RawSun } from "./sunrise";
import { osloDateKey, osloOffset } from "@/lib/time";

const BASE = "https://api.met.no/weatherapi";

export type Location = { key: string; name: string; lat: number; lon: number };

export type Fetched<T> = {
  data: T;
  /** When MET produced the response (Date header). */
  fetchedAt: string;
  /** MET's Expires header: we must not ask again before this. */
  expiresAt: string;
};

export function homePlace(): Location {
  return { key: "home", name: "Hjemme", ...homeLocation() };
}

export function allPlaces(): Location[] {
  return [homePlace(), ...PLACES];
}

export const forecastTag = (key: string) => `forecast-${key}`;
export const NOWCAST_TAG = "nowcast-home";

/**
 * MET terms: identifying User-Agent, max 4 decimals, honour Expires.
 * Our fixed intervals (forecast 20 min, nowcast 5 min) are never shorter than MET's
 * Expires in practice (~5 min); the manual refresh button checks expiresAt explicitly.
 * Cached in Next's fetch cache, which persists across serverless instances on Vercel.
 */
async function metFetch<T>(path: string, revalidate: number, tag: string): Promise<Fetched<T>> {
  const res = await cachedFetch(
    `${BASE}${path}`,
    { headers: { "User-Agent": metUserAgent(), Accept: "application/json" } },
    { revalidate, tags: [tag] },
  );
  if (!res.ok) throw new Error(`MET responded ${res.status} for ${path.split("?")[0]}`);
  const data = (await res.json()) as T;
  const date = res.headers.get("date");
  const expires = res.headers.get("expires");
  const fetchedAt = date ? new Date(date) : new Date();
  return {
    data,
    fetchedAt: fetchedAt.toISOString(),
    expiresAt: expires ? new Date(expires).toISOString() : fetchedAt.toISOString(),
  };
}

const coords = (place: Location) => `lat=${roundCoord(place.lat)}&lon=${roundCoord(place.lon)}`;

export function getForecast(place: Location) {
  return metFetch<RawForecast>(
    `/locationforecast/2.0/compact?${coords(place)}`,
    REFRESH.forecastSeconds,
    forecastTag(place.key),
  );
}

export function getNowcast(place: Location) {
  return metFetch<RawNowcast>(`/nowcast/2.0/complete?${coords(place)}`, REFRESH.nowcastSeconds, NOWCAST_TAG);
}

/** Sunrise/sunset for the Oslo calendar day of `now`. The date is in the URL, so each day is its own cache entry. */
export function getSun(place: Location, now: Date) {
  return metFetch<RawSun>(
    `/sunrise/3.0/sun?${coords(place)}&date=${osloDateKey(now)}&offset=${encodeURIComponent(osloOffset(now))}`,
    REFRESH.sunSeconds,
    "sun-home",
  );
}
