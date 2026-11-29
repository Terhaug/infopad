/** Raw MET Nowcast 2.0 "complete" (only the fields we use). */
export type RawNowcast = {
  properties: {
    meta: { radar_coverage?: string };
    timeseries: { time: string; data: { instant: { details: { precipitation_rate?: number } } } }[];
  };
};

export type RainAlert =
  | { kind: "unavailable" }
  | { kind: "dry" }
  /** Rain expected to start within the window. */
  | { kind: "starting"; at: string; minutes: number }
  /** Raining now; `stopsAt` set if it stops within the window. */
  | { kind: "raining"; stopsAt: string | null; minutes: number | null };

/** mm/h. Below this we treat it as dry (radar noise / drizzle that doesn't matter). */
export const RAIN_THRESHOLD = 0.1;
export const RAIN_WINDOW_MINUTES = 90;

export function rainAlert(raw: RawNowcast, now: Date): RainAlert {
  const { meta, timeseries } = raw.properties;
  if (meta.radar_coverage && meta.radar_coverage !== "ok") return { kind: "unavailable" };

  const windowEnd = now.getTime() + RAIN_WINDOW_MINUTES * 60_000;
  // Steps are 5 minutes; keep the step we're in (started < 5 min ago) and those within the window.
  const steps = timeseries.filter((s) => {
    const t = new Date(s.time).getTime();
    return t > now.getTime() - 5 * 60_000 && t <= windowEnd;
  });
  if (steps.length === 0) return { kind: "unavailable" };

  const wet = (s: (typeof steps)[number]) =>
    (s.data.instant.details.precipitation_rate ?? 0) >= RAIN_THRESHOLD;
  const minutesUntil = (time: string) =>
    Math.max(0, Math.round((new Date(time).getTime() - now.getTime()) / 60_000));

  if (wet(steps[0])) {
    const dry = steps.find((s) => !wet(s));
    return dry
      ? { kind: "raining", stopsAt: dry.time, minutes: minutesUntil(dry.time) }
      : { kind: "raining", stopsAt: null, minutes: null };
  }

  const first = steps.find(wet);
  return first ? { kind: "starting", at: first.time, minutes: minutesUntil(first.time) } : { kind: "dry" };
}
