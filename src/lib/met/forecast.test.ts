import { describe, expect, it } from "vitest";
import {
  currentWeather,
  dailyForecast,
  hourlyForecast,
  type ForecastEntry,
  type RawForecast,
} from "./forecast";

function hourly(time: string, temp: number, precip = 0, symbol = "cloudy"): ForecastEntry {
  return {
    time,
    data: {
      instant: { details: { air_temperature: temp, wind_speed: 2 } },
      next_1_hours: { summary: { symbol_code: symbol }, details: { precipitation_amount: precip } },
      next_6_hours: { summary: { symbol_code: symbol }, details: { precipitation_amount: precip * 6 } },
    },
  };
}

function sixHourly(time: string, temp: number, precip = 0, symbol = "fair_day"): ForecastEntry {
  return {
    time,
    data: {
      instant: { details: { air_temperature: temp } },
      next_6_hours: { summary: { symbol_code: symbol }, details: { precipitation_amount: precip } },
    },
  };
}

/** Hourly from 2026-11-30T05:00Z for `n` hours, temperature = hour index. */
function series(n: number): ForecastEntry[] {
  const start = Date.parse("2026-11-30T05:00:00Z");
  return Array.from({ length: n }, (_, i) =>
    hourly(new Date(start + i * 3_600_000).toISOString().replace(".000", ""), i),
  );
}

const forecast = (entries: ForecastEntry[]): RawForecast => ({ properties: { timeseries: entries } });

describe("currentWeather", () => {
  it("uses the latest entry that has started, even if the series begins in the past", () => {
    const now = new Date("2026-11-30T07:30:00Z");
    expect(currentWeather(forecast(series(10)), now)?.temperature).toBe(2); // 07:00Z entry
  });

  it("returns null for an empty series", () => {
    expect(currentWeather(forecast([]), new Date())).toBeNull();
  });
});

describe("hourlyForecast", () => {
  it("returns the next N hours after the current one", () => {
    const now = new Date("2026-11-30T07:30:00Z");
    const hours = hourlyForecast(forecast(series(30)), now, 12);
    expect(hours).toHaveLength(12);
    expect(hours[0].time).toBe("2026-11-30T08:00:00Z");
  });

  it("stops where the series switches to 6-hour steps", () => {
    const entries = [...series(3), sixHourly("2026-11-30T12:00:00Z", 5)];
    const hours = hourlyForecast(forecast(entries), new Date("2026-11-30T05:10:00Z"), 12);
    expect(hours).toHaveLength(2);
  });
});

describe("dailyForecast", () => {
  it("groups by Oslo date with min/max and summed precipitation", () => {
    // 2026-11-30T23:00Z is already 1 December in Oslo (UTC+1).
    const entries = [
      hourly("2026-11-30T22:00:00Z", 1, 0.5),
      hourly("2026-11-30T23:00:00Z", -3, 0.2),
      hourly("2026-12-01T05:00:00Z", -1, 0.3),
      sixHourly("2026-12-01T11:00:00Z", 4, 1.0, "rain"),
      sixHourly("2026-12-01T17:00:00Z", 2, 0),
    ];
    const days = dailyForecast(forecast(entries), new Date("2026-11-30T21:30:00Z"), "2026-12-01", 3);
    expect(days).toHaveLength(1);
    expect(days[0]).toMatchObject({
      date: "2026-12-01",
      min: -3,
      max: 4,
      symbol: "rain",
      precipitation: 1.5,
    });
  });

  it("ignores entries before the current hour and limits the number of days", () => {
    const entries = series(80); // ~3.3 days
    const days = dailyForecast(forecast(entries), new Date("2026-11-30T10:15:00Z"), "2026-11-30", 2);
    expect(days.map((d) => d.date)).toEqual(["2026-11-30", "2026-12-01"]);
    expect(days[0].min).toBe(5); // entry 10:00Z has temp 5; earlier ones are excluded
  });
});
