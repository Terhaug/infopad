import type { StopConfig } from "@/config/infopad";
import { formatClock } from "@/lib/time";

/** Raw shape from Entur JourneyPlanner v3 (only the fields we query). */
export type RawEstimatedCall = {
  aimedDepartureTime: string;
  expectedDepartureTime: string;
  realtime: boolean;
  cancellation: boolean;
  destinationDisplay: { frontText: string } | null;
  serviceJourney: { id: string; line: { publicCode: string; transportMode: string } };
};

export type RawQuay = {
  id: string;
  estimatedCalls: RawEstimatedCall[];
};

export type Departure = {
  key: string;
  line: string;
  transportMode: string;
  destination: string;
  aimed: string;
  expected: string;
  realtime: boolean;
  cancelled: boolean;
};

export type StopDepartures = {
  stopId: string;
  name: string;
  mode: "rail" | "bus";
  departures: Departure[];
};

/**
 * Picks the next departures for one stop: only allowlisted (quay, line) pairs,
 * not yet departed, merged across quays and sorted by expected time.
 */
export function selectDepartures(quays: RawQuay[], stop: StopConfig, now: Date, count: number): Departure[] {
  const byId = new Map(quays.map((q) => [q.id, q]));
  const seen = new Set<string>();
  const result: Departure[] = [];

  for (const filter of stop.quays) {
    const quay = byId.get(filter.id);
    if (!quay) continue;
    for (const call of quay.estimatedCalls) {
      const line = call.serviceJourney.line.publicCode;
      if (!filter.lines.includes(line)) continue;
      if (new Date(call.expectedDepartureTime).getTime() < now.getTime()) continue;
      const key = `${call.serviceJourney.id}|${call.aimedDepartureTime}`;
      if (seen.has(key)) continue;
      seen.add(key);
      result.push({
        key,
        line,
        transportMode: call.serviceJourney.line.transportMode,
        destination: call.destinationDisplay?.frontText ?? "",
        aimed: call.aimedDepartureTime,
        expected: call.expectedDepartureTime,
        realtime: call.realtime,
        cancelled: call.cancellation,
      });
    }
  }

  return result
    .sort((a, b) => new Date(a.expected).getTime() - new Date(b.expected).getTime())
    .slice(0, count);
}

/** Delayed when the shown clock time differs from the timetable (minute resolution). */
export function isDelayed(departure: Departure): boolean {
  return (
    departure.realtime &&
    !departure.cancelled &&
    formatClock(departure.expected) !== formatClock(departure.aimed)
  );
}
