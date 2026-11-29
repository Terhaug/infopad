import { describe, expect, it } from "vitest";
import type { StopConfig } from "@/config/infopad";
import { isDelayed, selectDepartures, type RawEstimatedCall, type RawQuay } from "./departures";

function call(
  line: string,
  aimed: string,
  opts: Partial<{
    expected: string;
    dest: string;
    cancelled: boolean;
    realtime: boolean;
    id: string;
    mode: string;
  }> = {},
): RawEstimatedCall {
  return {
    aimedDepartureTime: aimed,
    expectedDepartureTime: opts.expected ?? aimed,
    realtime: opts.realtime ?? true,
    cancellation: opts.cancelled ?? false,
    destinationDisplay: { frontText: opts.dest ?? "Oslo" },
    serviceJourney: {
      id: opts.id ?? `${line}-${aimed}`,
      line: { publicCode: line, transportMode: opts.mode ?? "bus" },
    },
  };
}

const floysbonn: StopConfig = {
  id: "NSR:StopPlace:3550",
  name: "Fløysbonn",
  mode: "bus",
  quays: [
    { id: "NSR:Quay:6304", lines: ["83"] },
    { id: "NSR:Quay:6305", lines: ["81", "84E"] },
  ],
};

const now = new Date("2026-11-30T07:00:00+01:00");

describe("selectDepartures", () => {
  it("only keeps allowlisted (quay, line) pairs", () => {
    const quays: RawQuay[] = [
      {
        id: "NSR:Quay:6304",
        estimatedCalls: [
          call("83", "2026-11-30T07:05:00+01:00", { dest: "Hausmanns bru" }),
          call("81", "2026-11-30T07:06:00+01:00", { dest: "Myrvoll stasjon" }), // wrong direction
        ],
      },
      {
        id: "NSR:Quay:6305",
        estimatedCalls: [
          call("580", "2026-11-30T07:02:00+01:00", { dest: "Kolbotn torg" }), // not allowlisted here
          call("81", "2026-11-30T07:03:00+01:00", { dest: "Filipstad" }),
        ],
      },
    ];
    const result = selectDepartures(quays, floysbonn, now, 3);
    expect(result.map((d) => `${d.line} ${d.destination}`)).toEqual(["81 Filipstad", "83 Hausmanns bru"]);
  });

  it("merges quays, sorts by expected time and limits the count", () => {
    const quays: RawQuay[] = [
      {
        id: "NSR:Quay:6304",
        estimatedCalls: [call("83", "2026-11-30T07:10:00+01:00"), call("83", "2026-11-30T07:20:00+01:00")],
      },
      {
        id: "NSR:Quay:6305",
        estimatedCalls: [
          call("81", "2026-11-30T07:04:00+01:00", { expected: "2026-11-30T07:12:00+01:00" }),
          call("84E", "2026-11-30T07:08:00+01:00"),
        ],
      },
    ];
    const result = selectDepartures(quays, floysbonn, now, 3);
    expect(result.map((d) => d.line)).toEqual(["84E", "83", "81"]);
  });

  it("drops departures that have already left (stale cache)", () => {
    const quays: RawQuay[] = [
      {
        id: "NSR:Quay:6304",
        estimatedCalls: [call("83", "2026-11-30T06:59:00+01:00"), call("83", "2026-11-30T07:01:00+01:00")],
      },
    ];
    expect(selectDepartures(quays, floysbonn, now, 3)).toHaveLength(1);
  });

  it("keeps cancelled departures so they can be shown as 'Innstilt'", () => {
    const quays: RawQuay[] = [
      { id: "NSR:Quay:6304", estimatedCalls: [call("83", "2026-11-30T07:05:00+01:00", { cancelled: true })] },
    ];
    expect(selectDepartures(quays, floysbonn, now, 3)[0].cancelled).toBe(true);
  });

  it("returns an empty list when nothing matches (e.g. 84E outside rush hour)", () => {
    expect(selectDepartures([], floysbonn, now, 3)).toEqual([]);
  });
});

describe("isDelayed", () => {
  const base = selectDepartures(
    [{ id: "NSR:Quay:6304", estimatedCalls: [call("83", "2026-11-30T07:23:00+01:00")] }],
    floysbonn,
    now,
    1,
  )[0];

  it("is false when the shown minute is unchanged (42 s late)", () => {
    expect(isDelayed({ ...base, expected: "2026-11-30T07:23:42+01:00" })).toBe(false);
  });

  it("is true when the shown minute changes", () => {
    expect(isDelayed({ ...base, expected: "2026-11-30T07:25:10+01:00" })).toBe(true);
  });

  it("is false without real-time data or when cancelled", () => {
    expect(isDelayed({ ...base, expected: "2026-11-30T07:30:00+01:00", realtime: false })).toBe(false);
    expect(isDelayed({ ...base, expected: "2026-11-30T07:30:00+01:00", cancelled: true })).toBe(false);
  });
});
