import { TIME_ZONE } from "@/config/infopad";

const clockFormat = new Intl.DateTimeFormat("nb-NO", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: TIME_ZONE,
});

/** "07:42" in Oslo time. */
export function formatClock(value: Date | string | number): string {
  const parts = clockFormat.formatToParts(new Date(value));
  const hour = parts.find((p) => p.type === "hour")?.value ?? "00";
  const minute = parts.find((p) => p.type === "minute")?.value ?? "00";
  return `${hour}:${minute}`;
}

const hourFormat = new Intl.DateTimeFormat("nb-NO", {
  hour: "numeric",
  hourCycle: "h23",
  timeZone: TIME_ZONE,
});

/** Hour of day (0–23) in Oslo time. */
export function osloHour(value: Date | string | number): number {
  return Number(hourFormat.format(new Date(value))) % 24;
}

const dateKeyFormat = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: TIME_ZONE,
});

/** "2026-11-30" — the calendar date in Oslo. */
export function osloDateKey(value: Date | string | number): string {
  return dateKeyFormat.format(new Date(value));
}

const longDateFormat = new Intl.DateTimeFormat("nb-NO", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: TIME_ZONE,
});

/** "Mandag 30. november" */
export function formatLongDate(value: Date | string | number): string {
  return capitalize(longDateFormat.format(new Date(value)));
}

export function capitalize(text: string): string {
  return text.charAt(0).toLocaleUpperCase("nb-NO") + text.slice(1);
}

const weekdayFormat = new Intl.DateTimeFormat("nb-NO", {
  weekday: "long",
  timeZone: TIME_ZONE,
});

/** "mandag" */
export function formatWeekday(value: Date | string | number): string {
  return weekdayFormat.format(new Date(value));
}

/** True inside [start, end) local hours. Handles windows that wrap midnight. */
export function isWithinHours(
  value: Date | string | number,
  window: { start: number; end: number },
): boolean {
  const hour = osloHour(value);
  if (window.start === window.end) return false;
  if (window.start < window.end) return hour >= window.start && hour < window.end;
  return hour >= window.start || hour < window.end;
}

const offsetFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: TIME_ZONE,
  timeZoneName: "longOffset",
});

/** Oslo's UTC offset at the given moment: "+01:00" (winter) or "+02:00" (summer). */
export function osloOffset(value: Date | string | number): string {
  const name = offsetFormat.formatToParts(new Date(value)).find((p) => p.type === "timeZoneName")?.value;
  const match = name?.match(/([+-]\d{2}:\d{2})$/);
  return match ? match[1] : "+00:00";
}

/** "14–15": the Oslo hour starting at `start` and the next one. */
export function formatHourRange(start: Date | string | number, hours = 1): string {
  const from = osloHour(start);
  const to = osloHour(new Date(start).getTime() + hours * 60 * 60 * 1000);
  return `${String(from).padStart(2, "0")}–${String(to).padStart(2, "0")}`;
}
