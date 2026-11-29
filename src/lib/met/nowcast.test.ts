import { describe, expect, it } from "vitest";
import { rainAlert, type RawNowcast } from "./nowcast";

const now = new Date("2026-11-30T12:00:00Z");

/** 5-minute steps starting 12:00Z with the given rates (mm/h). */
function nowcast(rates: number[], coverage = "ok"): RawNowcast {
  return {
    properties: {
      meta: { radar_coverage: coverage },
      timeseries: rates.map((rate, i) => ({
        time: new Date(now.getTime() + i * 5 * 60_000).toISOString(),
        data: { instant: { details: { precipitation_rate: rate } } },
      })),
    },
  };
}

describe("rainAlert", () => {
  it("is dry when nothing is expected within 90 minutes", () => {
    expect(rainAlert(nowcast(Array(23).fill(0)), now)).toEqual({ kind: "dry" });
  });

  it("reports when rain starts", () => {
    const rates = Array(23).fill(0);
    rates[5] = 0.8; // 25 min
    expect(rainAlert(nowcast(rates), now)).toMatchObject({ kind: "starting", minutes: 25 });
  });

  it("ignores rain beyond the 90 minute window", () => {
    const rates = Array(23).fill(0);
    rates[20] = 2; // 100 min
    expect(rainAlert(nowcast(rates), now)).toEqual({ kind: "dry" });
  });

  it("ignores values below the threshold", () => {
    expect(rainAlert(nowcast([0.05, 0.05, 0.05]), now)).toEqual({ kind: "dry" });
  });

  it("reports ongoing rain and when it stops", () => {
    expect(rainAlert(nowcast([1, 1, 1, 0, 0]), now)).toMatchObject({ kind: "raining", minutes: 15 });
    expect(rainAlert(nowcast([1, 1, 1]), now)).toMatchObject({ kind: "raining", stopsAt: null });
  });

  it("is unavailable without radar coverage", () => {
    expect(rainAlert(nowcast([5], "temporarily unavailable"), now)).toEqual({ kind: "unavailable" });
  });
});
