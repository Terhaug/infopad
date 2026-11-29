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
  /** Electricity prices (hvakosterstrommen.no). Tomorrow's prices are published ~13:00. */
  pricesSeconds: 60 * 60,
  /** Shared iCloud calendar (iCloud itself publishes changes with a few minutes' delay). */
  calendarSeconds: 15 * 60,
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
  power: 3 * REFRESH.pricesSeconds,
  calendar: 3 * REFRESH.calendarSeconds,
} as const;

/** Calendar widget on Hjem. */
export const CALENDAR = {
  /** Days shown in the week view (from today). */
  days: 7,
  /** Lines in the compact widget before "+N til i dag". */
  compactLines: 3,
  /** The week view closes by itself after this long without a touch. */
  autoCloseSeconds: 2 * 60,
} as const;

export const KIOSK = {
  /** How often the browser asks whether a new version is deployed (reloads when it is). */
  versionCheckSeconds: 5 * 60,
  /** Safety reload once a night at this Oslo hour (inside the refresh pause). */
  nightlyReloadHour: 4,
  /** Other tabs go back to Hjem after this long without a touch (the wall screen stays glanceable). */
  returnHomeAfterSeconds: 5 * 60,
} as const;

/**
 * Electricity ("Energi" tab). Prices are spot prices for the area, shown incl. VAT; grid tariff
 * (nettleie) is not included. Decisions: Decisions log, round 9.
 */
export const ELECTRICITY = {
  area: "NO1",
  vatRate: 0.25,
  /**
   * Norgespris (fixed price, incl. VAT), newest last. 2026: 50 øre incl. VAT (40 øre excl.),
   * regjeringen.no / NVE. Add the 2027 price when it is final (proposed: 45 øre excl. VAT).
   */
  norgespris: [{ from: "2025-10-01", nokPerKwh: 0.5 }],
  /** Length of the "cheapest hours" window (e.g. for charging the car). */
  cheapWindowHours: 3,
} as const;

/**
 * Theme: dark in [start, end) local hours, light otherwise. The toggle button overrides
 * the schedule until the next scheduled switch. Stored per device (localStorage).
 */
export const DARK_HOURS = { start: 18, end: 8 } as const;

/** Tabs. The tab bar is hidden while there is only one. */
export const TABS = [
  { href: "/", label: "Hjem" },
  { href: "/energi", label: "Energi" },
  { href: "/kontroller", label: "Kontroller" },
] as const;

/** Spotify (music widget on the Kontroller tab + mini player on Hjem). One household account. */
export const SPOTIFY = {
  /** Kontroller tab: how often "now playing" is fetched while the tab is visible. */
  pollSeconds: 5,
  /** Mini player on Hjem: slower, and paused during the night pause. */
  miniPollSeconds: 30,
} as const;
