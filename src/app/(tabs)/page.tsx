import { Suspense } from "react";
import {
  DEPARTURES_TITLE,
  DeparturesSkeleton,
  DeparturesWidget,
} from "@/components/departures/departures-widget";
import { WidgetBoundary } from "@/components/widget-boundary";
import { WEATHER_TITLE, WeatherSkeleton, WeatherWidget } from "@/components/weather/weather-widget";

/**
 * Home tab: departures + weather. Landscape: side by side. Portrait: stacked.
 * Each widget has its own error boundary, so one crashing widget doesn't take down the other.
 */
export default function HomePage() {
  return (
    <div className="grid h-full min-h-0 gap-5 portrait:grid-rows-[auto_1fr] landscape:grid-cols-[1.15fr_1fr]">
      <WidgetBoundary title={DEPARTURES_TITLE}>
        <Suspense fallback={<DeparturesSkeleton />}>
          <DeparturesWidget />
        </Suspense>
      </WidgetBoundary>
      <WidgetBoundary title={WEATHER_TITLE}>
        <Suspense fallback={<WeatherSkeleton />}>
          <WeatherWidget />
        </Suspense>
      </WidgetBoundary>
    </div>
  );
}
