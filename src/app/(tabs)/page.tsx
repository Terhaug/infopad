import { Suspense } from "react";
import { CalendarSkeleton, CalendarWidget } from "@/components/calendar/calendar-widget";
import {
  DEPARTURES_TITLE,
  DeparturesSkeleton,
  DeparturesWidget,
} from "@/components/departures/departures-widget";
import { HomeBoard } from "@/components/home/home-board";
import { DeparturesTile, TileSkeleton, WeatherTile } from "@/components/home/tiles";
import { WidgetBoundary } from "@/components/widget-boundary";
import { WEATHER_TITLE, WeatherSkeleton, WeatherWidget } from "@/components/weather/weather-widget";

/**
 * Home tab: departures (+ compact calendar under them) and weather. Tapping the calendar opens a
 * week view while departures and weather shrink to one-line tiles. Each widget has its own error
 * boundary, so one crashing widget doesn't take down the others.
 */
export default function HomePage() {
  return (
    <HomeBoard
      departures={
        <WidgetBoundary title={DEPARTURES_TITLE}>
          <Suspense fallback={<DeparturesSkeleton />}>
            <DeparturesWidget />
          </Suspense>
        </WidgetBoundary>
      }
      weather={
        <WidgetBoundary title={WEATHER_TITLE}>
          <Suspense fallback={<WeatherSkeleton />}>
            <WeatherWidget />
          </Suspense>
        </WidgetBoundary>
      }
      calendar={
        <WidgetBoundary title="Kalender">
          <Suspense fallback={<CalendarSkeleton />}>
            <CalendarWidget />
          </Suspense>
        </WidgetBoundary>
      }
      departuresTile={
        <Suspense fallback={<TileSkeleton />}>
          <DeparturesTile />
        </Suspense>
      }
      weatherTile={
        <Suspense fallback={<TileSkeleton />}>
          <WeatherTile />
        </Suspense>
      }
    />
  );
}
