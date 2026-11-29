"use server";

import { refresh, updateTag } from "next/cache";
import { DEPARTURES_TAG } from "@/lib/entur/client";
import { PRICES_TAG } from "@/lib/power/client";
import { CALENDAR_TAG } from "@/lib/calendar/client";
import {
  allPlaces,
  forecastTag,
  getForecast,
  getNowcast,
  homePlace,
  NOWCAST_TAG,
  type Fetched,
} from "@/lib/met/client";

/** "Oppdater" on departures: always fetch fresh data from Entur. */
export async function refreshDepartures() {
  updateTag(DEPARTURES_TAG);
  refresh();
}

/**
 * "Oppdater" on weather: only refetch sources whose MET Expires has passed
 * (MET terms of use). Otherwise the cached copy already is MET's latest data.
 * A source that failed has nothing cached, so it is invalidated to retry.
 */
export async function refreshWeather() {
  const now = Date.now();
  const sources: { tag: string; load: () => Promise<Fetched<unknown>> }[] = [
    ...allPlaces().map((place) => ({ tag: forecastTag(place.key), load: () => getForecast(place) })),
    { tag: NOWCAST_TAG, load: () => getNowcast(homePlace()) },
  ];

  await Promise.all(
    sources.map(async ({ tag, load }) => {
      try {
        const { expiresAt } = await load();
        if (new Date(expiresAt).getTime() <= now) updateTag(tag);
      } catch {
        updateTag(tag);
      }
    }),
  );
  refresh();
}

/** "Oppdater" on electricity prices (hvakosterstrommen.no has no usage limits we know of). */
export async function refreshPower() {
  updateTag(PRICES_TAG);
  refresh();
}

/** "Oppdater" on the calendar: fetch the iCloud feed again now. */
export async function refreshCalendar() {
  updateTag(CALENDAR_TAG);
  refresh();
}
