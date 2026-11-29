/**
 * InfoPad configuration. Decisions behind these values live on the Trello board
 * (cards "*C* Decisions log" and "*C* Data sources & stops").
 *
 * Personal data (home coordinates, email) is NOT here — it comes from env vars.
 */

export type QuayFilter = {
  /** NSR quay id, e.g. "NSR:Quay:1116" */
  id: string;
  /** Line public codes to show from this quay (the "towards Oslo" allowlist). */
  lines: string[];
};

export type StopConfig = {
  id: string;
  name: string;
  /** Shown as an icon on the stop card. */
  mode: "rail" | "bus";
  quays: QuayFilter[];
};

export type PlaceConfig = {
  key: string;
  name: string;
  lat: number;
  lon: number;
};

export const TIME_ZONE = "Europe/Oslo";

/** Departures towards Oslo. Verified against Entur weekday timetable 2026-11-30. */
export const STOPS: StopConfig[] = [
  {
    id: "NSR:StopPlace:58861",
    name: "Solbråtan stasjon",
    mode: "rail",
    quays: [{ id: "NSR:Quay:1116", lines: ["L2"] }],
  },
  {
    id: "NSR:StopPlace:3540",
    name: "Sofiemyråsen",
    mode: "bus",
    quays: [{ id: "NSR:Quay:6284", lines: ["83"] }],
  },
  {
    id: "NSR:StopPlace:3550",
    name: "Fløysbonn",
    mode: "bus",
    quays: [
      { id: "NSR:Quay:6304", lines: ["83"] },
      { id: "NSR:Quay:6305", lines: ["81", "84E"] },
    ],
  },
  {
    id: "NSR:StopPlace:3503",
    name: "Frøyas vei",
    mode: "bus",
    quays: [{ id: "NSR:Quay:6220", lines: ["84E", "580"] }],
  },
];

export const DEPARTURES_PER_STOP = 3;

/** Extra places with a short weather summary. Home comes from HOME_LAT/HOME_LON. */
export const PLACES: PlaceConfig[] = [
  { key: "oslo", name: "Oslo", lat: 59.9139, lon: 10.7522 },
  { key: "grimstad", name: "Grimstad", lat: 58.3405, lon: 8.5934 },
];

export const REFRESH = {
  /** How often the browser asks the server for a fresh render. */
  clientIntervalSeconds: 30,
  /** Server-side cache lifetimes per source. */
  departuresSeconds: 30,
  forecastSeconds: 20 * 60,
  nowcastSeconds: 5 * 60,
  /** Sunrise/sunset. The date is part of the URL, so a new day always gets a new entry. */
  sunSeconds: 12 * 60 * 60,
  /** No automatic refresh in this local-time window (hours, [start, end)). Saves Vercel invocations. */
  quietHours: { start: 0, end: 5 },
} as const;

/**
 * A widget is dimmed with a hint when its data is older than this.
 * Roughly 3x the refresh interval, with room for the stale-while-revalidate cache.
 */
export const STALE_AFTER_SECONDS = {
  departures: 3 * 60,
  weather: 3 * REFRESH.forecastSeconds,
} as const;

export const KIOSK = {
  /** How often the browser asks whether a new version is deployed (reloads when it is). */
  versionCheckSeconds: 5 * 60,
  /** Safety reload once a night at this Oslo hour (inside the refresh pause). */
  nightlyReloadHour: 4,
} as const;

/**
 * Theme: dark in [start, end) local hours, light otherwise. The toggle button overrides
 * the schedule until the next scheduled switch. Stored per device (localStorage).
 */
export const DARK_HOURS = { start: 18, end: 8 } as const;

/** Tabs. The tab bar is hidden while there is only one. */
export const TABS = [{ href: "/", label: "Hjem" }] as const;
