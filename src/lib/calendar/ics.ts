import ICAL from "ical.js";
import { addDays, osloMidnight, type CalEvent } from "./days";

const MAX_OCCURRENCES = 5000; // per recurring event: guards against endless rules

const dateKeyOf = (t: ICAL.Time) =>
  `${t.year}-${String(t.month).padStart(2, "0")}-${String(t.day).padStart(2, "0")}`;

function toEvent(key: string, item: ICAL.Event, start: ICAL.Time, end: ICAL.Time | null): CalEvent {
  const allDay = start.isDate;
  if (allDay) {
    const first = dateKeyOf(start);
    // DTEND is exclusive for all-day events; missing DTEND means one day.
    const after = end ? dateKeyOf(end) : addDays(first, 1);
    return {
      key,
      title: item.summary || "(uten tittel)",
      location: item.location || null,
      allDay: true,
      start: osloMidnight(first).toISOString(),
      end: osloMidnight(after > first ? after : addDays(first, 1)).toISOString(),
    };
  }
  const s = start.toJSDate();
  const e = end ? end.toJSDate() : s;
  return {
    key,
    title: item.summary || "(uten tittel)",
    location: item.location || null,
    allDay: false,
    start: s.toISOString(),
    end: (e > s ? e : s).toISOString(),
  };
}

/**
 * Parse an iCalendar feed and return all occurrences overlapping [from, to).
 * Recurring events are expanded (RRULE/RDATE/EXDATE) and moved/changed occurrences
 * (RECURRENCE-ID) replace their originals. Time zones come from the feed's VTIMEZONEs.
 */
export function parseCalendar(ics: string, from: Date, to: Date): CalEvent[] {
  const root = new ICAL.Component(ICAL.parse(ics));
  for (const tz of root.getAllSubcomponents("vtimezone")) {
    const tzid = tz.getFirstPropertyValue("tzid");
    if (typeof tzid === "string" && !ICAL.TimezoneService.has(tzid)) ICAL.TimezoneService.register(tz);
  }

  const vevents = root.getAllSubcomponents("vevent").map((c) => new ICAL.Event(c));
  const exceptions = vevents.filter((e) => e.isRecurrenceException());
  const masters = vevents.filter((e) => !e.isRecurrenceException());
  for (const ex of exceptions) masters.find((m) => m.uid === ex.uid)?.relateException(ex);

  const fromMs = from.getTime();
  const toMs = to.getTime();
  const out: CalEvent[] = [];

  for (const ev of masters) {
    if (!ev.startDate) continue;
    if (!ev.isRecurring()) {
      const item = toEvent(ev.uid, ev, ev.startDate, ev.endDate);
      if (new Date(item.start).getTime() < toMs && new Date(item.end).getTime() > fromMs) out.push(item);
      continue;
    }
    const it = ev.iterator();
    for (let i = 0, next = it.next(); next && i < MAX_OCCURRENCES; i++, next = it.next()) {
      const d = ev.getOccurrenceDetails(next);
      const item = toEvent(`${ev.uid}/${next.toString()}`, d.item, d.startDate, d.endDate);
      if (new Date(item.start).getTime() >= toMs) break;
      if (new Date(item.end).getTime() > fromMs) out.push(item);
    }
  }
  return out;
}
