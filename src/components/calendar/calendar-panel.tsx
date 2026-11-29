"use client";

import { CalendarDays, ChevronRight, X } from "lucide-react";
import { refreshCalendar } from "@/app/actions";
import { useHomeExpand } from "@/components/home/home-board";
import { RefreshButton } from "@/components/refresh-button";
import { Card } from "@/components/ui/card";
import { MockBanner } from "@/components/controls/control-card";
import { Freshness } from "@/components/freshness";
import { CALENDAR, STALE_AFTER_SECONDS } from "@/config/infopad";
import { eventTimeLabel, isOngoing, type CalEvent, type Compact, type Day } from "@/lib/calendar/days";
import { capitalize, formatClock, formatWeekday, osloDateKey } from "@/lib/time";
import { cn } from "@/lib/utils";

type Props =
  | { state: "unconfigured" | "error" }
  | { state: "ok"; now: string; compact: Compact; week: Day[]; updatedAt: string; mock: boolean };

const TITLE = "Kalender";

function dayLabel(dateKey: string, now: string): string {
  const today = osloDateKey(now);
  if (dateKey === today) return "I dag";
  const date = new Date(`${dateKey}T12:00:00Z`);
  const tomorrow = osloDateKey(new Date(now).getTime() + 24 * 60 * 60 * 1000);
  if (dateKey === tomorrow) return "I morgen";
  return `${capitalize(formatWeekday(date))} ${Number(dateKey.slice(8))}.`;
}

/** Compact card under the departures; tap → week view (via HomeBoard). */
export function CalendarPanel(props: Props) {
  const { expanded, expand, collapse } = useHomeExpand();

  if (props.state !== "ok") {
    return (
      <Card className="gap-2 px-5 py-4">
        <Header />
        <p className="text-base text-muted-foreground">
          {props.state === "unconfigured"
            ? "Kalenderen er ikke satt opp ennå."
            : "Kunne ikke hente kalenderen."}
        </p>
      </Card>
    );
  }

  if (expanded) return <WeekView {...props} onClose={collapse} />;

  const { compact, now } = props;
  return (
    <Card
      role="button"
      tabIndex={0}
      onClick={expand}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && expand()}
      aria-label="Åpne kalenderen for hele uken"
      className="min-h-0 cursor-pointer gap-2 px-5 py-4"
    >
      <Header hint mock={props.mock} />
      {compact.kind === "today" && (
        <ul className="flex flex-col gap-1.5">
          {compact.events.slice(0, CALENDAR.compactLines).map((e) => (
            <EventLine key={e.key} event={e} dateKey={osloDateKey(now)} now={now} />
          ))}
          {compact.events.length > CALENDAR.compactLines && (
            <li className="text-sm text-muted-foreground">
              +{compact.events.length - CALENDAR.compactLines} til i dag
            </li>
          )}
        </ul>
      )}
      {compact.kind === "next" && (
        <p className="flex min-w-0 items-baseline gap-2 text-lg">
          <span className="shrink-0 text-muted-foreground">
            Neste: {dayLabel(osloDateKey(compact.event.start), now).toLowerCase()}
            {!compact.event.allDay && ` ${formatClock(compact.event.start)}`}
          </span>
          <span className="truncate">{compact.event.title}</span>
        </p>
      )}
      {compact.kind === "none" && <p className="text-lg text-muted-foreground">Ingen avtaler denne uken</p>}
    </Card>
  );
}

function Header({ hint = false, mock = false }: { hint?: boolean; mock?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-2 text-sm font-medium tracking-[0.18em] text-muted-foreground uppercase">
        <CalendarDays className="size-4" aria-hidden /> {TITLE}
      </h2>
      {mock && <MockBanner compact />}
      {hint && (
        <span className="flex items-center text-sm text-muted-foreground">
          Uke <ChevronRight className="size-4" aria-hidden />
        </span>
      )}
    </div>
  );
}

function EventLine({ event, dateKey, now }: { event: CalEvent; dateKey: string; now: string }) {
  const ongoing = isOngoing(event, new Date(now));
  return (
    <li className="flex min-w-0 items-baseline gap-3 text-lg">
      <span
        className={cn(
          "shrink-0 text-base tabular-nums",
          event.allDay ? "text-sage" : "text-muted-foreground",
        )}
      >
        {eventTimeLabel(event, dateKey, formatClock)}
      </span>
      <span className="truncate">{event.title}</span>
      {ongoing && <span className="shrink-0 rounded-full bg-sage/15 px-2 text-sm text-sage">nå</span>}
    </li>
  );
}

function WeekView({
  now,
  week,
  updatedAt,
  mock,
  onClose,
}: {
  now: string;
  week: Day[];
  updatedAt: string;
  mock: boolean;
  onClose: () => void;
}) {
  return (
    <Card className="flex min-h-0 flex-col gap-3 px-5 py-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-medium tracking-[0.18em] text-muted-foreground uppercase">
          <CalendarDays className="size-4" aria-hidden /> {TITLE} · neste {week.length} dager
        </h2>
        {mock && <MockBanner compact />}
        <button
          type="button"
          onClick={onClose}
          className="flex items-center gap-2 rounded-full bg-foreground px-4 py-2 text-base text-background"
        >
          <X className="size-4" aria-hidden /> Lukk
        </button>
      </div>
      <Freshness
        updatedAt={updatedAt}
        staleAfterSeconds={STALE_AFTER_SECONDS.calendar}
        fill
        actions={<RefreshButton action={refreshCalendar} />}
      >
        <ol className="grid min-h-0 flex-1 gap-2 portrait:auto-rows-min portrait:grid-cols-1 portrait:overflow-y-auto landscape:grid-cols-7">
          {week.map((day, i) => (
            <li
              key={day.dateKey}
              className={cn(
                "flex min-h-0 flex-col gap-2 rounded-lg p-3 landscape:overflow-y-auto",
                i === 0 ? "bg-sage/10" : "bg-secondary/60",
              )}
            >
              <h3 className={cn("text-base font-medium", i === 0 && "text-sage")}>
                {dayLabel(day.dateKey, now)}
              </h3>
              {day.events.length === 0 && <p className="text-sm text-muted-foreground">–</p>}
              <ul className="flex flex-col gap-2">
                {day.events.map((e) => (
                  <li
                    key={e.key}
                    className={cn(
                      "flex flex-col rounded-md px-2 py-1.5",
                      e.allDay ? "bg-sage/15" : "bg-card",
                      isOngoing(e, new Date(now)) && "ring-2 ring-sage/40",
                    )}
                  >
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {eventTimeLabel(e, day.dateKey, formatClock)}
                    </span>
                    <span className="text-base leading-snug break-words">{e.title}</span>
                    {e.location && (
                      <span className="truncate text-xs text-muted-foreground">{e.location}</span>
                    )}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </Freshness>
    </Card>
  );
}
