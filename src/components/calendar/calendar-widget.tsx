import { unstable_rethrow } from "next/navigation";
import { connection } from "next/server";
import { CALENDAR } from "@/config/infopad";
import { getCalendar } from "@/lib/calendar/client";
import { buildWeek, compactView } from "@/lib/calendar/days";
import { CalendarPanel } from "./calendar-panel";

/**
 * Shared iCloud calendar on Hjem. Computes the compact view and the week on the server (fresh on
 * every 30 s refresh, so finished events disappear) and hands them to the client panel.
 * Errors are logged without the URL or any event contents.
 */
export async function CalendarWidget() {
  await connection();
  const now = new Date();
  const data = await loadCalendar(now);
  if (data === "error") return <CalendarPanel state="error" />;
  if (!data) return <CalendarPanel state="unconfigured" />;
  return (
    <CalendarPanel
      state="ok"
      now={now.toISOString()}
      compact={compactView(data.events, now, CALENDAR.days)}
      week={buildWeek(data.events, now, CALENDAR.days)}
      updatedAt={data.fetchedAt}
      mock={data.mock ?? false}
    />
  );
}

async function loadCalendar(now: Date) {
  try {
    return await getCalendar(now);
  } catch (error) {
    unstable_rethrow(error);
    console.error("Calendar failed", error instanceof Error ? error.message : "unknown error");
    return "error" as const;
  }
}

export function CalendarSkeleton() {
  return <div className="h-28 animate-pulse rounded-lg bg-card/70" />;
}
