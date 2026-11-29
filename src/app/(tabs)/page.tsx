import { Suspense } from "react";
import { DeparturesSkeleton, DeparturesWidget } from "@/components/departures/departures-widget";
import { WeatherSkeleton, WeatherWidget } from "@/components/weather/weather-widget";

/** Home tab: departures + weather. Landscape: side by side. Portrait: stacked. */
export default function HomePage() {
  return (
    <div className="grid h-full min-h-0 gap-5 portrait:grid-rows-[auto_1fr] landscape:grid-cols-[1.15fr_1fr]">
      <Suspense fallback={<DeparturesSkeleton />}>
        <DeparturesWidget />
      </Suspense>
      <Suspense fallback={<WeatherSkeleton />}>
        <WeatherWidget />
      </Suspense>
    </div>
  );
}
