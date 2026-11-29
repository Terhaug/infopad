import { osloDateKey } from "@/lib/time";

/** One entry from hvakosterstrommen.no (hourly, or 15-minute since Oct 2025). Prices excl. VAT. */
export type RawPrice = {
  NOK_per_kWh: number;
  time_start: string;
  time_end: string;
};

export type HourPrice = {
  /** ISO start of the hour. */
  start: string;
  /** NOK/kWh incl. VAT (average of the hour's intervals). */
  nok: number;
};

const HOUR = 60 * 60 * 1000;

/** Averages the intervals of each hour and adds VAT. Sorted by time. */
export function toHourly(raw: RawPrice[], vatRate: number): HourPrice[] {
  const buckets = new Map<number, number[]>();
  for (const p of raw) {
    const t = new Date(p.time_start).getTime();
    if (Number.isNaN(t) || !Number.isFinite(p.NOK_per_kWh)) continue;
    const hour = Math.floor(t / HOUR) * HOUR; // Norwegian offsets are whole hours
    const list = buckets.get(hour) ?? [];
    list.push(p.NOK_per_kWh);
    buckets.set(hour, list);
  }
  return [...buckets.entries()]
    .sort(([a], [b]) => a - b)
    .map(([hour, values]) => ({
      start: new Date(hour).toISOString(),
      nok: (values.reduce((sum, v) => sum + v, 0) / values.length) * (1 + vatRate),
    }));
}

/** The hour containing `now`, if present. */
export function priceAt(hours: HourPrice[], now: Date): HourPrice | null {
  const hour = Math.floor(now.getTime() / HOUR) * HOUR;
  return hours.find((h) => new Date(h.start).getTime() === hour) ?? null;
}

export type PriceWindow = { start: string; end: string; average: number };

/**
 * Cheapest run of `length` consecutive hours that starts at or after the current hour.
 * Gaps (missing hours) break a run. Null when there is no such run.
 */
export function cheapestWindow(hours: HourPrice[], length: number, now: Date): PriceWindow | null {
  const from = Math.floor(now.getTime() / HOUR) * HOUR;
  let best: PriceWindow | null = null;
  for (let i = 0; i + length <= hours.length; i++) {
    const run = hours.slice(i, i + length);
    const first = new Date(run[0].start).getTime();
    if (first < from) continue;
    const contiguous = run.every((h, j) => new Date(h.start).getTime() === first + j * HOUR);
    if (!contiguous) continue;
    const average = run.reduce((sum, h) => sum + h.nok, 0) / length;
    if (!best || average < best.average) {
      best = { start: run[0].start, end: new Date(first + length * HOUR).toISOString(), average };
    }
  }
  return best;
}

/** Norgespris (incl. VAT) in force on the Oslo date of `now`: the newest entry with from <= date. */
export function norgesprisAt(
  table: readonly { from: string; nokPerKwh: number }[],
  now: Date,
): number | null {
  const date = osloDateKey(now);
  let price: number | null = null;
  for (const entry of table) if (entry.from <= date) price = entry.nokPerKwh;
  return price;
}
