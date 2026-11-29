import { Suspense } from "react";
import { POWER_TITLE, PowerSkeleton, PowerWidget } from "@/components/power/power-widget";
import { WidgetBoundary } from "@/components/widget-boundary";

/**
 * Energi tab: electricity prices now. Room for Home Assistant (heating, lights) and
 * cost analysis later.
 */
export default function EnergyPage() {
  return (
    <div className="h-full min-h-0">
      <WidgetBoundary title={POWER_TITLE}>
        <Suspense fallback={<PowerSkeleton />}>
          <PowerWidget />
        </Suspense>
      </WidgetBoundary>
    </div>
  );
}
