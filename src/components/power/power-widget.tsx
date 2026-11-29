import { unstable_rethrow } from "next/navigation";
import { connection } from "next/server";
import { refreshPower } from "@/app/actions";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton, WidgetError, WidgetShell } from "@/components/widget";
import { ELECTRICITY, STALE_AFTER_SECONDS } from "@/config/infopad";
import { formatNok } from "@/lib/format";
import { getDayPrices, type DayPrices } from "@/lib/power/client";
import { cheapestWindow, norgesprisAt, priceAt, type PriceWindow } from "@/lib/power/prices";
import { formatHourRange, osloDateKey } from "@/lib/time";
import { PriceChart } from "./price-chart";

export const POWER_TITLE = `Strømpris ${ELECTRICITY.area}`;
const TITLE = POWER_TITLE;
const DAY = 24 * 60 * 60 * 1000;

export async function PowerWidget() {
  await connection(); // prices are cached 1 h (tomorrow: 15 min until published)
  const now = new Date();
  const [today, tomorrow] = await Promise.allSettled([
    getDayPrices(now),
    getDayPrices(new Date(now.getTime() + DAY), { upcoming: true }),
  ]);
  for (const r of [today, tomorrow]) {
    if (r.status === "rejected") {
      unstable_rethrow(r.reason);
      console.error("Electricity prices failed", r.reason);
    }
  }

  if (today.status === "rejected" || !today.value) {
    return (
      <WidgetShell title={TITLE} staleAfterSeconds={STALE_AFTER_SECONDS.power} fill action={refreshPower}>
        <WidgetError message="Kunne ikke hente strømpriser." />
      </WidgetShell>
    );
  }

  const todayPrices = today.value;
  const tomorrowPrices = tomorrow.status === "fulfilled" ? tomorrow.value : null;
  const allHours = [...todayPrices.hours, ...(tomorrowPrices?.hours ?? [])];
  const current = priceAt(allHours, now);
  const norgespris = norgesprisAt(ELECTRICITY.norgespris, now);
  const window = cheapestWindow(allHours, ELECTRICITY.cheapWindowHours, now);

  return (
    <WidgetShell
      title={TITLE}
      staleAfterSeconds={STALE_AFTER_SECONDS.power}
      fill
      action={refreshPower}
      updatedAt={todayPrices.fetchedAt}
    >
      <div className="grid h-full min-h-0 gap-4 portrait:grid-rows-[auto_minmax(0,1fr)] landscape:grid-cols-[minmax(0,1fr)_minmax(0,1.8fr)]">
        <div className="flex min-h-0 flex-col gap-4">
          <NowCard nok={current?.nok ?? null} hourStart={current?.start ?? null} norgespris={norgespris} />
          <WindowCard window={window} now={now} />
          <DayStats day={todayPrices} />
        </div>
        <div className="flex min-h-0 flex-col gap-4">
          <PriceChart
            title="I dag"
            hours={todayPrices.hours}
            now={current?.start ?? null}
            norgespris={norgespris}
            windowStart={window?.start ?? null}
            windowEnd={window?.end ?? null}
          />
          {tomorrowPrices ? (
            <PriceChart
              title="I morgen"
              hours={tomorrowPrices.hours}
              now={null}
              norgespris={norgespris}
              windowStart={window?.start ?? null}
              windowEnd={window?.end ?? null}
            />
          ) : (
            <Card className="py-4">
              <CardContent className="px-5 text-lg text-muted-foreground">
                Morgendagens priser kommer ca. kl. 13.
              </CardContent>
            </Card>
          )}
          <p className="pr-1 text-right text-sm text-muted-foreground">
            Spotpris inkl. mva, uten nettleie · Kilde: hvakosterstrommen.no
          </p>
        </div>
      </div>
    </WidgetShell>
  );
}

function NowCard({
  nok,
  hourStart,
  norgespris,
}: {
  nok: number | null;
  hourStart: string | null;
  norgespris: number | null;
}) {
  const diff = nok !== null && norgespris !== null ? nok - norgespris : null;
  return (
    <Card className="py-5">
      <CardContent className="flex flex-col gap-2 px-5">
        <span className="text-base text-muted-foreground">
          Spotpris nå{hourStart && <span className="tabular-nums"> · kl. {formatHourRange(hourStart)}</span>}
        </span>
        <span className="flex items-baseline gap-2">
          <span className="text-6xl font-light tracking-tight tabular-nums">
            {nok === null ? "–" : formatNok(nok)}
          </span>
          <span className="text-xl text-muted-foreground">kr/kWh</span>
        </span>
        {norgespris !== null && (
          <span className="text-lg text-muted-foreground tabular-nums">
            Norgespris {formatNok(norgespris)} kr
            {diff !== null && Math.abs(diff) >= 0.005 && (
              <>
                {" · spot er "}
                <span className="font-medium text-foreground">{formatNok(Math.abs(diff))} kr</span>
                {diff > 0 ? " dyrere" : " billigere"}
              </>
            )}
          </span>
        )}
      </CardContent>
    </Card>
  );
}

function WindowCard({ window, now }: { window: PriceWindow | null; now: Date }) {
  const day =
    window && osloDateKey(window.start) === osloDateKey(now)
      ? "i dag"
      : window && osloDateKey(window.start) === osloDateKey(now.getTime() + DAY)
        ? "i morgen"
        : "";
  return (
    <Card className="py-4">
      <CardContent className="flex flex-col gap-1 px-5">
        <span className="flex items-center gap-2 text-base text-muted-foreground">
          <span className="size-3 rounded-sm bg-sage" aria-hidden />
          Billigste {ELECTRICITY.cheapWindowHours} timer
        </span>
        {window ? (
          <span className="flex items-baseline justify-between gap-3 tabular-nums">
            <span className="text-2xl font-medium">
              {day} {formatHourRange(window.start, ELECTRICITY.cheapWindowHours)}
            </span>
            <span className="text-lg text-muted-foreground">snitt {formatNok(window.average)} kr</span>
          </span>
        ) : (
          <span className="text-lg text-muted-foreground">Ingen priser framover ennå</span>
        )}
      </CardContent>
    </Card>
  );
}

function DayStats({ day }: { day: DayPrices }) {
  const values = day.hours.map((h) => h.nok);
  const avg = values.reduce((s, v) => s + v, 0) / values.length;
  const stats = [
    ["Lavest", Math.min(...values)],
    ["Snitt", avg],
    ["Høyest", Math.max(...values)],
  ] as const;
  return (
    <Card className="py-4">
      <CardContent className="grid grid-cols-3 gap-2 px-5">
        {stats.map(([label, value]) => (
          <span key={label} className="flex flex-col">
            <span className="text-sm text-muted-foreground">{label} i dag</span>
            <span className="text-xl tabular-nums">{formatNok(value)} kr</span>
          </span>
        ))}
      </CardContent>
    </Card>
  );
}

export function PowerSkeleton() {
  return (
    <WidgetShell title={TITLE} staleAfterSeconds={STALE_AFTER_SECONDS.power} fill action={refreshPower}>
      <div className="grid h-full gap-4 landscape:grid-cols-[minmax(0,1fr)_minmax(0,1.8fr)]">
        <div className="flex flex-col gap-4">
          <Skeleton className="h-40" />
          <Skeleton className="h-24" />
          <Skeleton className="h-20" />
        </div>
        <div className="flex flex-col gap-4">
          <Skeleton className="h-48" />
          <Skeleton className="h-48" />
        </div>
      </div>
    </WidgetShell>
  );
}
