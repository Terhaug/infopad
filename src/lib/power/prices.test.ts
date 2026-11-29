import { describe, expect, it } from "vitest";
import { cheapestWindow, norgesprisAt, priceAt, toHourly, type HourPrice, type RawPrice } from "./prices";

const raw = (start: string, minutes: number, nok: number): RawPrice => ({
  NOK_per_kWh: nok,
  time_start: start,
  time_end: new Date(new Date(start).getTime() + minutes * 60_000).toISOString(),
});

/** Hourly prices from 00:00 Oslo (winter) on 2026-11-30. */
function day(prices: number[]): HourPrice[] {
  return prices.map((nok, i) => ({ start: new Date(Date.UTC(2026, 10, 29, 23 + i)).toISOString(), nok }));
}

describe("toHourly", () => {
  it("adds VAT to hourly prices", () => {
    const hours = toHourly([raw("2026-11-30T00:00:00+01:00", 60, 1)], 0.25);
    expect(hours).toEqual([{ start: "2026-11-29T23:00:00.000Z", nok: 1.25 }]);
  });

  it("averages 15-minute intervals per hour", () => {
    const hours = toHourly(
      [
        raw("2026-11-30T01:00:00+01:00", 15, 1),
        raw("2026-11-30T00:15:00+01:00", 15, 2),
        raw("2026-11-30T00:00:00+01:00", 15, 1),
        raw("2026-11-30T00:30:00+01:00", 15, 2),
        raw("2026-11-30T00:45:00+01:00", 15, 3),
      ],
      0,
    );
    expect(hours.map((h) => h.nok)).toEqual([2, 1]);
    expect(hours[0].start).toBe("2026-11-29T23:00:00.000Z");
  });
});

describe("priceAt", () => {
  it("finds the current hour", () => {
    const hours = day([1, 2, 3]);
    expect(priceAt(hours, new Date("2026-11-30T00:30:00Z"))?.nok).toBe(2);
    expect(priceAt(hours, new Date("2026-11-30T05:00:00Z"))).toBeNull();
  });
});

describe("cheapestWindow", () => {
  const hours = day([5, 1, 1, 1, 4, 0.5, 0.5, 9]);
  it("finds the cheapest run of consecutive hours", () => {
    const w = cheapestWindow(hours, 2, new Date("2026-11-29T23:10:00Z"));
    expect(w).toEqual({ start: "2026-11-30T04:00:00.000Z", end: "2026-11-30T06:00:00.000Z", average: 0.5 });
  });

  it("ignores hours that have passed", () => {
    // Cheaper runs earlier in the day have passed; only 05:00Z-07:00Z is left.
    const w = cheapestWindow(hours, 2, new Date("2026-11-30T05:10:00Z"));
    expect(w).toEqual({ start: "2026-11-30T05:00:00.000Z", end: "2026-11-30T07:00:00.000Z", average: 4.75 });
  });

  it("does not bridge gaps", () => {
    const gappy = [...day([1, 1]).slice(0, 1), ...day([9, 9, 1]).slice(2)];
    expect(cheapestWindow(gappy, 2, new Date("2026-11-29T23:00:00Z"))).toBeNull();
  });
});

describe("norgesprisAt", () => {
  const table = [
    { from: "2025-10-01", nokPerKwh: 0.5 },
    { from: "2027-01-01", nokPerKwh: 0.56 },
  ];
  it("uses the newest price in force on the Oslo date", () => {
    expect(norgesprisAt(table, new Date("2026-12-31T22:30:00Z"))).toBe(0.5); // 23:30 in Oslo
    expect(norgesprisAt(table, new Date("2026-12-31T23:30:00Z"))).toBe(0.56); // 00:30 on 1 Jan
    expect(norgesprisAt(table, new Date("2025-01-01T12:00:00Z"))).toBeNull();
  });
});
