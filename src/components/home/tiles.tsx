import { CloudSun, TrainFront } from "lucide-react";
import { connection } from "next/server";
import { formatTemp } from "@/lib/format";
import { getDepartures } from "@/lib/entur/client";
import { getForecast, homePlace } from "@/lib/met/client";
import { currentWeather } from "@/lib/met/forecast";
import { SYMBOL_NAMES_NB } from "@/lib/met/symbol-names";
import { formatClock } from "@/lib/time";
import { ShrunkTile } from "./home-board";

/** "L2 16:23 · 83 16:13": the next departure from the first stops. Same cache as the full widget. */
export async function DeparturesTile() {
  await connection();
  const result = await getDepartures(new Date()).catch(() => null);
  const next = (result?.stops ?? [])
    .map((s) => s.departures.find((d) => !d.cancelled))
    .filter((d) => d !== undefined)
    .slice(0, 3)
    .map((d) => `${d.line} ${formatClock(d.expected)}`);
  return (
    <ShrunkTile
      title="Avganger"
      summary={next.length ? next.join(" · ") : "Ingen avganger"}
      icon={<TrainFront className="size-5 shrink-0 text-sage" aria-hidden />}
    />
  );
}

/** "−1° · Lett snø" for home. Same cache as the full weather widget. */
export async function WeatherTile() {
  await connection();
  const forecast = await getForecast(homePlace()).catch(() => null);
  const now = forecast ? currentWeather(forecast.data, new Date()) : null;
  const base = now?.symbol?.replace(/_(day|night|polartwilight)$/, "");
  const text = now
    ? [formatTemp(now.temperature), base ? SYMBOL_NAMES_NB[base] : null].filter(Boolean).join(" · ")
    : "Utilgjengelig";
  return (
    <ShrunkTile
      title="Været"
      summary={text}
      icon={<CloudSun className="size-5 shrink-0 text-wx-sun" aria-hidden />}
    />
  );
}

export function TileSkeleton() {
  return <div className="h-16 animate-pulse rounded-lg bg-card/70" />;
}
