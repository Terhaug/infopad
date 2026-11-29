import { osloDateKey } from "@/lib/time";
import { addDays, osloMidnight, type CalEvent } from "./days";

/**
 * MOCK calendar for local layout testing (CALENDAR_MOCK=1, development only; ignored in production).
 * Today: an all-day event, one happening now and one later. Then 1–3 events per day for six days,
 * including a multi-day all-day event and one that crosses midnight.
 */
export function mockCalendarEvents(now: Date): CalEvent[] {
  const today = osloDateKey(now);
  const at = (dayOffset: number, hour: number, minute = 0) =>
    new Date(osloMidnight(addDays(today, dayOffset)).getTime() + (hour * 60 + minute) * 60_000).toISOString();
  const allDay = (dayOffset: number, days = 1) => ({
    allDay: true,
    start: osloMidnight(addDays(today, dayOffset)).toISOString(),
    end: osloMidnight(addDays(today, dayOffset + days)).toISOString(),
  });
  const timed = (startIso: string, minutes: number) => ({
    allDay: false,
    start: startIso,
    end: new Date(new Date(startIso).getTime() + minutes * 60_000).toISOString(),
  });
  // "Now"-relative events for today so they are never already finished.
  const nowStart = new Date(Math.floor(now.getTime() / 900_000) * 900_000 - 15 * 60_000).toISOString();
  // In two hours, but still today (at the latest 23:30), so today always has three events.
  const latestToday = osloMidnight(addDays(today, 1)).getTime() - 30 * 60_000;
  const later = new Date(
    Math.min(Math.floor(now.getTime() / 900_000) * 900_000 + 2 * 3600_000, latestToday),
  ).toISOString();

  const list: [string, string | null, { allDay: boolean; start: string; end: string }][] = [
    ["M: Lillejulaften hos mamma", null, allDay(0)],
    ["T: Tannlege", "Kolbotn tannklinikk", timed(nowStart, 60)],
    ["Middag med Kari og Ola", "Hjemme", timed(later, 120)],
    ["Fotball Emma", "Sofiemyr stadion", timed(at(1, 17, 30), 90)],
    ["M: Yoga", null, timed(at(1, 20), 60)],
    ["Bursdag Tore", null, allDay(2)],
    ["T: Julebord jobb", "Oslo sentrum", timed(at(2, 19), 300)],
    ["Nattevakt", null, timed(at(2, 23), 7 * 60)], // crosses midnight
    ["Handle til helgen", null, timed(at(3, 16), 60)],
    ["Besøk av Tore og Mari Ann", null, allDay(4, 2)], // two days
    ["M: Frisør", null, timed(at(4, 10), 45)],
    ["Kino", "Colosseum", timed(at(4, 21), 150)],
    ["Familiemiddag", null, timed(at(5, 15), 180)],
    ["Ski i Sørmarka", null, timed(at(6, 10), 180)],
    ["T: Trening", null, timed(at(6, 18), 60)],
  ];
  return list.map(([title, location, t], i) => ({ key: `mock-${i}`, title, location, ...t }));
}
