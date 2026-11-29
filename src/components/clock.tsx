"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { formatClock, formatLongDate } from "@/lib/time";

function subscribe(onChange: () => void) {
  const id = setInterval(onChange, 1000);
  return () => clearInterval(id);
}

// Snapshot at minute resolution so React only re-renders when the shown time changes.
const getSnapshot = () => Math.floor(Date.now() / 60_000);
const getServerSnapshot = () => null;

/** Clock and date. `children` is shown under the date (sunrise/sunset). */
export function Clock({ children }: { children?: ReactNode }) {
  const minute = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  if (minute === null) {
    return <div className="h-16" aria-hidden />;
  }
  const now = minute * 60_000;
  return (
    <div className="flex items-center gap-4">
      <time
        className="text-6xl font-light tracking-tight tabular-nums md:text-7xl"
        dateTime={new Date(now).toISOString()}
      >
        {formatClock(now)}
      </time>
      <div className="flex flex-col gap-0.5">
        <span className="text-xl text-muted-foreground md:landscape:text-2xl">{formatLongDate(now)}</span>
        {children}
      </div>
    </div>
  );
}
