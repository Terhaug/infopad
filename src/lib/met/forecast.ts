import { osloDateKey } from "@/lib/time";

/** Raw MET Locationforecast 2.0 "compact" (only the fields we use). */
type Period = {
  summary: { symbol_code: string };
  details?: { precipitation_amount?: number };
};

export type ForecastEntry = {
  time: string;
  data: {
    instant: {
      details: {
        air_temperature?: number;
        wind_speed?: number;
        wind_from_direction?: number;
      };
    };
    next_1_hours?: Period;
    next_6_hours?: Period;
    next_12_hours?: Period;
  };
};

export type RawForecast = {
  properties: { timeseries: ForecastEntry[] };
};

export type CurrentWeather = {
  time: string;
  temperature: number | null;
  windSpeed: number | null;
  symbol: string | null;
  precipitationNextHour: number | null;
};

export type HourForecast = {
  time: string;
  temperature: number | null;
  symbol: string | null;
  precipitation: number | null;
};

export type DayForecast = {
  /** "2026-11-30" (Oslo date) */
  date: string;
  /** An instant on that date, handy for formatting the weekday. */
  time: string;
  min: number | null;
  max: number | null;
  symbol: string | null;
  precipitation: number;
};

const HOUR_MS = 60 * 60 * 1000;

function shortSymbol(entry: ForecastEntry): string | null {
  const d = entry.data;
  return (
    d.next_1_hours?.summary.symbol_code ??
    d.next_6_hours?.summary.symbol_code ??
    d.next_12_hours?.summary.symbol_code ??
    null
  );
}

/** The entry for the hour we're in: the latest entry that has already started. */
function currentIndex(series: ForecastEntry[], now: Date): number {
  let index = 0;
  for (let i = 0; i < series.length; i++) {
    if (new Date(series[i].time).getTime() <= now.getTime()) index = i;
    else break;
  }
  return index;
}

export function currentWeather(raw: RawForecast, now: Date): CurrentWeather | null {
  const series = raw.properties.timeseries;
  if (series.length === 0) return null;
  const entry = series[currentIndex(series, now)];
  const details = entry.data.instant.details;
  return {
    time: entry.time,
    temperature: details.air_temperature ?? null,
    windSpeed: details.wind_speed ?? null,
    symbol: shortSymbol(entry),
    precipitationNextHour: entry.data.next_1_hours?.details?.precipitation_amount ?? null,
  };
}

/** The next `hours` whole hours after the current one (hourly steps only). */
export function hourlyForecast(raw: RawForecast, now: Date, hours: number): HourForecast[] {
  const series = raw.properties.timeseries;
  if (series.length === 0) return [];
  const start = currentIndex(series, now) + 1;
  const result: HourForecast[] = [];
  for (let i = start; i < series.length && result.length < hours; i++) {
    const entry = series[i];
    if (!entry.data.next_1_hours) break; // past the hourly part of the series
    result.push({
      time: entry.time,
      temperature: entry.data.instant.details.air_temperature ?? null,
      symbol: entry.data.next_1_hours.summary.symbol_code,
      precipitation: entry.data.next_1_hours.details?.precipitation_amount ?? null,
    });
  }
  return result;
}

/**
 * Daily summaries per Oslo calendar date, starting at `fromDate` (inclusive).
 * - min/max: over instant temperatures that date (from `now` onward for today)
 * - symbol: the 6-hour period starting around midday, else any period that date
 * - precipitation: hourly amounts where available, 6-hour amounts in the 6-hour part
 */
export function dailyForecast(raw: RawForecast, now: Date, fromDate: string, days: number): DayForecast[] {
  const series = raw.properties.timeseries;
  const byDate = new Map<string, ForecastEntry[]>();
  const nowHourStart = now.getTime() - (now.getTime() % HOUR_MS);

  for (const entry of series) {
    if (new Date(entry.time).getTime() < nowHourStart) continue;
    const date = osloDateKey(entry.time);
    if (date < fromDate) continue;
    const list = byDate.get(date) ?? [];
    list.push(entry);
    byDate.set(date, list);
  }

  const result: DayForecast[] = [];
  for (const [date, entries] of [...byDate.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    if (result.length >= days) break;
    const temps = entries
      .map((e) => e.data.instant.details.air_temperature)
      .filter((t): t is number => typeof t === "number");

    let precipitation = 0;
    for (const e of entries) {
      precipitation +=
        e.data.next_1_hours?.details?.precipitation_amount ??
        e.data.next_6_hours?.details?.precipitation_amount ??
        0;
    }

    const midday = entries.find((e) => {
      const hour = new Date(e.time).getUTCHours();
      return hour >= 10 && hour <= 13 && e.data.next_6_hours;
    });
    const symbol =
      midday?.data.next_6_hours?.summary.symbol_code ??
      entries.find((e) => e.data.next_6_hours)?.data.next_6_hours?.summary.symbol_code ??
      entries.find((e) => e.data.next_12_hours)?.data.next_12_hours?.summary.symbol_code ??
      shortSymbol(entries[0]);

    result.push({
      date,
      time: entries[0].time,
      min: temps.length ? Math.min(...temps) : null,
      max: temps.length ? Math.max(...temps) : null,
      symbol,
      precipitation: Math.round(precipitation * 10) / 10,
    });
  }
  return result;
}
