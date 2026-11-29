import { unstable_rethrow } from "next/navigation";
import { connection } from "next/server";
import { refreshDepartures } from "@/app/actions";
import { BusFront, TrainFront } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton, WidgetError, WidgetShell } from "@/components/widget";
import { STALE_AFTER_SECONDS, STOPS } from "@/config/infopad";
import { getDepartures } from "@/lib/entur/client";
import { isDelayed, type Departure, type StopDepartures } from "@/lib/entur/departures";
import { formatClock } from "@/lib/time";
import { cn } from "@/lib/utils";

export const DEPARTURES_TITLE = "Avganger mot Oslo";
const TITLE = DEPARTURES_TITLE;

export async function DeparturesWidget() {
  await connection(); // render per request, data comes from the 30 s fetch cache
  const now = new Date();
  const result = await getDepartures(now).catch((error: unknown) => {
    unstable_rethrow(error);
    console.error("Departures failed", error);
    return null;
  });

  if (!result) {
    return (
      <WidgetShell
        title={TITLE}
        staleAfterSeconds={STALE_AFTER_SECONDS.departures}
        action={refreshDepartures}
      >
        <WidgetError message="Kunne ikke hente avganger fra Entur." />
      </WidgetShell>
    );
  }

  return (
    <WidgetShell
      title={TITLE}
      staleAfterSeconds={STALE_AFTER_SECONDS.departures}
      action={refreshDepartures}
      updatedAt={result.fetchedAt}
    >
      <div className="grid min-h-0 auto-rows-min grid-cols-1 gap-4 sm:grid-cols-2">
        {result.stops.map((stop) => (
          <StopCard key={stop.stopId} stop={stop} />
        ))}
      </div>
    </WidgetShell>
  );
}

export function DeparturesSkeleton() {
  return (
    <WidgetShell title={TITLE} staleAfterSeconds={STALE_AFTER_SECONDS.departures} action={refreshDepartures}>
      <div className="grid flex-1 auto-rows-min grid-cols-1 gap-4 sm:grid-cols-2">
        {STOPS.map((stop) => (
          <Skeleton key={stop.id} className="h-48" />
        ))}
      </div>
    </WidgetShell>
  );
}

function StopCard({ stop }: { stop: StopDepartures }) {
  return (
    <Card className="gap-3 py-4">
      <CardHeader className="px-5">
        <CardTitle className="flex items-center gap-2 text-lg font-medium">
          {stop.mode === "rail" ? (
            <TrainFront className="size-5 text-sage" />
          ) : (
            <BusFront className="size-5 text-clay" />
          )}
          {stop.name}
        </CardTitle>
      </CardHeader>
      <CardContent className="px-5">
        {stop.departures.length === 0 ? (
          <p className="py-2 text-lg text-muted-foreground">Ingen avganger mot Oslo nå</p>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {stop.departures.map((d) => (
              <DepartureRow key={d.key} departure={d} />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function DepartureRow({ departure: d }: { departure: Departure }) {
  const delayed = isDelayed(d);
  return (
    <li
      className={cn(
        "grid animate-in grid-cols-[auto_1fr_auto] items-center gap-3 text-xl duration-700 fade-in",
        d.cancelled && "opacity-60",
      )}
    >
      <LineBadge line={d.line} mode={d.transportMode} />
      <span className={cn("truncate text-lg", d.cancelled && "line-through")}>{d.destination}</span>
      <span className="flex items-baseline gap-2 tabular-nums">
        {d.cancelled ? (
          <>
            <span className="text-base font-medium text-destructive">Innstilt</span>
            <span className="text-2xl font-medium line-through">{formatClock(d.aimed)}</span>
          </>
        ) : (
          <>
            {delayed && (
              <span className="text-base text-muted-foreground line-through">{formatClock(d.aimed)}</span>
            )}
            <span className={cn("text-2xl font-medium", delayed && "text-alert")}>
              {formatClock(d.expected)}
            </span>
          </>
        )}
      </span>
    </li>
  );
}

function LineBadge({ line, mode }: { line: string; mode: string }) {
  return (
    <span
      className={cn(
        "min-w-14 rounded-full px-3 py-0.5 text-center text-base font-semibold text-badge-foreground",
        mode === "rail" ? "bg-sage" : "bg-clay",
      )}
    >
      {line}
    </span>
  );
}
