import "server-only";
import { CALENDAR, REFRESH } from "@/config/infopad";
import { cachedFetch } from "@/lib/cached-fetch";
import { osloDateKey } from "@/lib/time";
import { addDays, osloMidnight, type CalEvent } from "./days";
import { parseCalendar } from "./ics";
import { mockCalendarEvents } from "./mock";

export const CALENDAR_TAG = "calendar";

/** CALENDAR_MOCK=1 shows made-up events for layout testing. Never in production. */
const mockMode = () => process.env.CALENDAR_MOCK === "1" && process.env.NODE_ENV !== "production";

/** The secret iCloud share link (webcal:// or https://). Null when the calendar isn't set up. */
function feedUrl(): string | null {
  const raw = process.env.CALENDAR_ICS_URL?.trim();
  if (!raw) return null;
  const url = raw.replace(/^webcal:\/\//i, "https://");
  return url.startsWith("https://") ? url : null;
}

export const calendarConfigured = () => mockMode() || feedUrl() !== null;

// Parsing ~300 events takes tens of ms; Hjem re-renders every 30 s. Keep the last result
// until the feed text or the day changes.
let memo: { text: string; day: string; events: CalEvent[] } | null = null;

export type CalendarData = { events: CalEvent[]; fetchedAt: string; mock?: boolean };

/**
 * Events from today (Oslo) through the next CALENDAR.days days, recurring events expanded.
 * Never logs the URL or event contents (both are private).
 */
export async function getCalendar(now: Date): Promise<CalendarData | null> {
  if (mockMode()) return { events: mockCalendarEvents(now), fetchedAt: now.toISOString(), mock: true };
  const url = feedUrl();
  if (!url) return null;
  const res = await cachedFetch(
    url,
    { headers: { Accept: "text/calendar" } },
    { revalidate: REFRESH.calendarSeconds, tags: [CALENDAR_TAG] },
  );
  if (!res.ok) throw new Error(`Calendar feed responded ${res.status}`);
  const text = await res.text();
  const day = osloDateKey(now);
  if (!memo || memo.text !== text || memo.day !== day) {
    const from = osloMidnight(day);
    const to = osloMidnight(addDays(day, CALENDAR.days + 1));
    memo = { text, day, events: parseCalendar(text, from, to) };
  }
  return { events: memo.events, fetchedAt: new Date(res.headers.get("date") ?? now).toISOString() };
}
