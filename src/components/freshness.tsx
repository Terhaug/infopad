"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { REFRESH } from "@/config/infopad";
import { isStale } from "@/lib/kiosk";
import { formatClock, isWithinHours } from "@/lib/time";
import { cn } from "@/lib/utils";

function subscribe(onChange: () => void) {
  const id = setInterval(onChange, 15_000);
  return () => clearInterval(id);
}
// 15 s resolution is plenty for staleness; keeps re-renders rare.
const getSnapshot = () => Math.floor(Date.now() / 15_000) * 15_000;
const getServerSnapshot = () => null;

/**
 * Widget content + "Oppdatert HH:MM". When the data is older than `staleAfterSeconds`
 * (no successful refresh for a while), the content is dimmed and the footer says so.
 * The clock runs in the browser, so this also works while the server can't be reached.
 */
export function Freshness({
  updatedAt,
  staleAfterSeconds,
  fill = false,
  actions,
  children,
}: {
  updatedAt?: string;
  staleAfterSeconds: number;
  fill?: boolean;
  actions: ReactNode;
  children: ReactNode;
}) {
  const now = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const stale = now !== null && isStale(updatedAt, now, staleAfterSeconds);
  const quiet = now !== null && isWithinHours(now, REFRESH.quietHours);

  return (
    <>
      <div
        className={cn(
          "flex min-h-0 flex-col transition-opacity duration-700",
          fill && "flex-1",
          stale && "opacity-45 grayscale-[30%]",
        )}
      >
        {children}
      </div>
      <footer className="flex items-center justify-end gap-3">
        {updatedAt && (
          <span className={cn("text-sm tabular-nums", stale ? "text-alert" : "text-muted-foreground")}>
            Oppdatert {formatClock(updatedAt)}
            {stale &&
              (quiet
                ? ` · nattpause til ${String(REFRESH.quietHours.end).padStart(2, "0")}:00`
                : " · kan være utdatert")}
          </span>
        )}
        {actions}
      </footer>
    </>
  );
}
