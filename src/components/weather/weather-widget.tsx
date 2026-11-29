import { Droplets, Wind } from "lucide-react";
import { unstable_rethrow } from "next/navigation";
import { connection } from "next/server";
import { refreshWeather } from "@/app/actions";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton, WidgetError, WidgetShell } from "@/components/widget";
import { PLACES, STALE_AFTER_SECONDS } from "@/config/infopad";
import { formatMm, formatTemp, formatWind } from "@/lib/format";
import { getForecast, getNowcast, homePlace, type Location } from "@/lib/met/client";
import { currentWeather, dailyForecast, hourlyForecast, type RawForecast } from "@/lib/met/forecast";
import { rainAlert, type RainAlert } from "@/lib/met/nowcast";
import { SYMBOL_NAMES_NB } from "@/lib/met/symbol-names";
import { capitalize, formatClock, formatWeekday, osloDateKey } from "@/lib/time";
import { cn } from "@/lib/utils";
import { WeatherIcon } from "./weather-icon";

export const WEATHER_TITLE = "Været";
const TITLE = WEATHER_TITLE;

export async function WeatherWidget() {
  await connection(); // render per request; forecast is cached 20 min, nowcast 5 min
  const now = new Date();
  const home = homeSafe();
  if (!home) {
    return (
      <WidgetShell title={TITLE} staleAfterSeconds={STALE_AFTER_SECONDS.weather} action={refreshWeather}>
        <WidgetError message="HOME_LAT / HOME_LON mangler i miljøvariablene." />
      </WidgetShell>
    );
  }

  const [homeForecast, nowcast, ...places] = await Promise.allSettled([
    getForecast(home),
    getNowcast(home),
    ...PLACES.map((p) => getForecast(p)),
  ]);
  for (const r of [homeForecast, nowcast, ...places]) {
    if (r.status === "rejected") {
      unstable_rethrow(r.reason);
      console.error("Weather source failed", r.reason);
    }
  }

  if (homeForecast.status === "rejected") {
    return (
      <WidgetShell title={TITLE} staleAfterSeconds={STALE_AFTER_SECONDS.weather} action={refreshWeather}>
        <WidgetError message="Kunne ikke hente værvarselet fra MET." />
      </WidgetShell>
    );
  }

  const forecast = homeForecast.value.data;
  const alert: RainAlert =
    nowcast.status === "fulfilled" ? rainAlert(nowcast.value.data, now) : { kind: "unavailable" };
  const tomorrow = osloDateKey(now.getTime() + 24 * 60 * 60 * 1000);

  return (
    <WidgetShell
      title={TITLE}
      staleAfterSeconds={STALE_AFTER_SECONDS.weather}
      action={refreshWeather}
      updatedAt={homeForecast.value.fetchedAt}
    >
      <div className="flex min-h-0 flex-col gap-3">
        <NowCard forecast={forecast} now={now} alert={alert} />
        <HourlyCard forecast={forecast} now={now} />
        <DaysCard forecast={forecast} now={now} fromDate={tomorrow} />
        <div className="grid grid-cols-2 gap-3">
          {PLACES.map((place, i) => {
            const result = places[i];
            return result.status === "fulfilled" ? (
              <PlaceCard key={place.key} place={place} forecast={result.value.data} now={now} />
            ) : (
              <Card key={place.key} className="py-4">
                <CardContent className="px-5 text-lg text-muted-foreground">
                  {place.name}: utilgjengelig
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </WidgetShell>
  );
}

function homeSafe(): Location | null {
  try {
    return homePlace();
  } catch {
    return null;
  }
}

export function WeatherSkeleton() {
  return (
    <WidgetShell title={TITLE} staleAfterSeconds={STALE_AFTER_SECONDS.weather} action={refreshWeather}>
      <div className="flex flex-1 flex-col gap-4">
        <Skeleton className="h-32" />
        <Skeleton className="h-28" />
        <Skeleton className="h-32" />
        <Skeleton className="h-24" />
      </div>
    </WidgetShell>
  );
}

/** Warm tint above zero, cool tint at zero and below (by the shown, rounded value). */
function tempColor(value: number | null) {
  if (value === null) return "";
  return Math.round(value) > 0 ? "text-warm" : "text-cool";
}

function NowCard({ forecast, now, alert }: { forecast: RawForecast; now: Date; alert: RainAlert }) {
  const current = currentWeather(forecast, now);
  const base = current?.symbol?.replace(/_(day|night|polartwilight)$/, "");
  return (
    <Card className="py-4">
      <CardContent className="flex items-center gap-5 px-5">
        <WeatherIcon symbol={current?.symbol ?? null} size={96} />
        <div className="flex flex-col">
          <span
            className={cn(
              "text-7xl leading-none font-light tracking-tight tabular-nums",
              tempColor(current?.temperature ?? null),
            )}
          >
            {formatTemp(current?.temperature ?? null)}
          </span>
          {base && <span className="mt-1 text-lg text-muted-foreground">{SYMBOL_NAMES_NB[base]}</span>}
        </div>
        <div className="ml-auto flex flex-col items-end gap-2 text-base text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Wind className="size-4" /> {formatWind(current?.windSpeed ?? null)}
          </span>
          <span className="flex items-center gap-1.5">
            <Droplets className="size-4" /> {formatMm(current?.precipitationNextHour ?? null)} neste time
          </span>
          <RainAlertPill alert={alert} />
        </div>
      </CardContent>
    </Card>
  );
}

function RainAlertPill({ alert }: { alert: RainAlert }) {
  if (alert.kind === "unavailable") return null;
  if (alert.kind === "dry") return <span>Opphold neste 90 min</span>;
  const text =
    alert.kind === "starting"
      ? alert.minutes <= 0
        ? "Regn starter nå"
        : `Regn om ${alert.minutes} min · ${formatClock(alert.at)}`
      : alert.stopsAt
        ? `Regner nå · opphold om ${alert.minutes} min`
        : "Regner nå";
  return (
    <span className="animate-in rounded-full bg-rain/15 px-3 py-1 text-base font-medium text-rain duration-700 fade-in">
      {text}
    </span>
  );
}

function HourlyCard({ forecast, now }: { forecast: RawForecast; now: Date }) {
  const hours = hourlyForecast(forecast, now, 12);
  return (
    <Card className="@container py-3">
      <CardContent className="grid grid-cols-6 gap-y-3 px-3 @lg:grid-cols-12">
        {hours.map((h) => (
          <div key={h.time} className="flex animate-in flex-col items-center gap-1 duration-700 fade-in">
            <span className="text-sm text-muted-foreground tabular-nums">
              {formatClock(h.time).slice(0, 2)}
            </span>
            <WeatherIcon symbol={h.symbol} size={44} />
            <span className={cn("text-base font-medium tabular-nums", tempColor(h.temperature))}>
              {formatTemp(h.temperature)}
            </span>
            <span className="h-4 text-xs text-rain tabular-nums">
              {h.precipitation && h.precipitation > 0 ? formatMm(h.precipitation).replace(" mm", "") : ""}
            </span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function DaysCard({ forecast, now, fromDate }: { forecast: RawForecast; now: Date; fromDate: string }) {
  const days = dailyForecast(forecast, now, fromDate, 3);
  return (
    <Card className="py-2">
      <CardContent className="flex flex-col divide-y divide-border px-5">
        {days.map((d) => (
          <div key={d.date} className="grid grid-cols-[1fr_auto_6rem_5rem] items-center gap-4 py-1 text-lg">
            <span>{capitalize(formatWeekday(d.time))}</span>
            <WeatherIcon symbol={d.symbol} size={40} />
            <span className="text-right tabular-nums">
              <span className={cn("font-medium", tempColor(d.max))}>{formatTemp(d.max)}</span>
              <span className="text-muted-foreground"> / {formatTemp(d.min)}</span>
            </span>
            <span className="text-right text-base text-rain tabular-nums">
              {d.precipitation > 0 ? formatMm(d.precipitation) : ""}
            </span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function PlaceCard({ place, forecast, now }: { place: Location; forecast: RawForecast; now: Date }) {
  const current = currentWeather(forecast, now);
  const [today, tomorrow] = dailyForecast(forecast, now, osloDateKey(now), 2);
  return (
    <Card className="py-4">
      <CardContent className="flex flex-col gap-2 px-5">
        <div className="flex items-center justify-between">
          <span className="text-lg font-medium">{place.name}</span>
          <span className="flex items-center gap-1">
            <WeatherIcon symbol={current?.symbol ?? null} size={48} />
            <span className={cn("text-4xl font-light tabular-nums", tempColor(current?.temperature ?? null))}>
              {formatTemp(current?.temperature ?? null)}
            </span>
          </span>
        </div>
        <div className="flex items-center justify-between text-base text-muted-foreground tabular-nums">
          {today && (
            <span>
              I dag {formatTemp(today.max)} / {formatTemp(today.min)}
            </span>
          )}
          {tomorrow && (
            <span className="flex items-center gap-1">
              I morgen <WeatherIcon symbol={tomorrow.symbol} size={28} /> {formatTemp(tomorrow.max)}
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
