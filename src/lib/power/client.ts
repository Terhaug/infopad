import "server-only";
import { ELECTRICITY, REFRESH } from "@/config/infopad";
import { cachedFetch } from "@/lib/cached-fetch";
import { osloDateKey } from "@/lib/time";
import { toHourly, type HourPrice, type RawPrice } from "./prices";

export const PRICES_TAG = "power-prices";

export type DayPrices = { date: string; hours: HourPrice[]; fetchedAt: string };

/**
 * Spot prices for one Oslo date from hvakosterstrommen.no (free, no key), incl. VAT.
 * Null when the day isn't published yet (tomorrow's prices come ~13:00) — those are
 * checked more often so they show up soon after publication.
 */
export async function getDayPrices(day: Date, { upcoming = false } = {}): Promise<DayPrices | null> {
  const date = osloDateKey(day);
  const [year, month, dom] = date.split("-");
  const res = await cachedFetch(
    `https://www.hvakosterstrommen.no/api/v1/prices/${year}/${month}-${dom}_${ELECTRICITY.area}.json`,
    { headers: { Accept: "application/json" } },
    { revalidate: upcoming ? 15 * 60 : REFRESH.pricesSeconds, tags: [PRICES_TAG] },
  );
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`hvakosterstrommen responded ${res.status} for ${date}`);
  const raw = (await res.json()) as RawPrice[];
  const hours = toHourly(raw, ELECTRICITY.vatRate);
  if (hours.length === 0) return null;
  return { date, hours, fetchedAt: new Date(res.headers.get("date") ?? Date.now()).toISOString() };
}
