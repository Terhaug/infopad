import { osloDateKey, osloHour } from "@/lib/time";

/** One calendar occurrence (recurring events are expanded). Times are ISO instants. */
export type CalEvent = {
  key: string;
  title: string;
  location: string | null;
  allDay: boolean;
  /** Timed: exact instants. All-day: Oslo midnight of the first day / the day after the last day. */
  start: string;
  end: string;
};

/** "2026-11-30" + n days (calendar arithmetic, DST-safe). */
export function addDays(dateKey: string, n: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** The instant of 00:00 in Oslo on `dateKey` (+01:00 in winter, +02:00 in summer). */
export function osloMidnight(dateKey: string): Date {
  for (const offset of ["+01:00", "+02:00"]) {
    const candidate = new Date(`${dateKey}T00:00:00${offset}`);
    if (osloDateKey(candidate) === dateKey && osloHour(candidate) === 0) return candidate;
  }
  return new Date(`${dateKey}T00:00:00+01:00`);
}

const ms = (iso: string) => new Date(iso).getTime();

/** Events overlapping [from, to), not finished at `now`. All-day first, then by start. */
function between(events: CalEvent[], from: Date, to: Date, now: number): CalEvent[] {
  return events
    .filter((e) => ms(e.start) < to.getTime() && ms(e.end) > from.getTime() && ms(e.end) > now)
    .sort((a, b) => Number(b.allDay) - Number(a.allDay) || ms(a.start) - ms(b.start));
}

export type Day = { dateKey: string; events: CalEvent[] };

/** `count` days from today (Oslo), each with its events. Finished events are left out. */
export function buildWeek(events: CalEvent[], now: Date, count = 7): Day[] {
  const today = osloDateKey(now);
  return Array.from({ length: count }, (_, i) => {
    const dateKey = addDays(today, i);
    return {
      dateKey,
      events: between(events, osloMidnight(dateKey), osloMidnight(addDays(dateKey, 1)), now.getTime()),
    };
  });
}

export type Compact =
  { kind: "today"; events: CalEvent[] } | { kind: "next"; event: CalEvent } | { kind: "none" };

/** Compact widget: today's remaining events; else the next upcoming event within the window; else none. */
export function compactView(events: CalEvent[], now: Date, windowDays = 7): Compact {
  const today = osloDateKey(now);
  const todays = between(events, osloMidnight(today), osloMidnight(addDays(today, 1)), now.getTime());
  if (todays.length > 0) return { kind: "today", events: todays };
  const next = between(events, now, osloMidnight(addDays(today, windowDays)), now.getTime()).filter(
    (e) => ms(e.start) >= now.getTime(),
  );
  const first = next.sort((a, b) => ms(a.start) - ms(b.start))[0];
  return first ? { kind: "next", event: first } : { kind: "none" };
}

export const isOngoing = (e: CalEvent, now: Date) =>
  !e.allDay && ms(e.start) <= now.getTime() && ms(e.end) > now.getTime();

/**
 * Time text for an event on a given day: "18:00–20:00", "Hele dagen", or for events that
 * cross midnight "fra 23:00" (first day) / "til 05:00" (last day) / "Hele dagen" (in between).
 */
export function eventTimeLabel(e: CalEvent, dateKey: string, clock: (iso: string) => string): string {
  if (e.allDay) return "Hele dagen";
  const dayStart = osloMidnight(dateKey).getTime();
  const dayEnd = osloMidnight(addDays(dateKey, 1)).getTime();
  const startsBefore = ms(e.start) < dayStart;
  const endsAfter = ms(e.end) > dayEnd;
  if (startsBefore && endsAfter) return "Hele dagen";
  if (startsBefore) return `til ${clock(e.end)}`;
  if (endsAfter) return `fra ${clock(e.start)}`;
  return ms(e.end) > ms(e.start) ? `${clock(e.start)}–${clock(e.end)}` : clock(e.start);
}
