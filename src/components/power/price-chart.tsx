"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { formatNok } from "@/lib/format";
import type { HourPrice } from "@/lib/power/prices";
import { formatHourRange, osloHour } from "@/lib/time";
import { cn } from "@/lib/utils";

/**
 * Hourly price bars for one day with a dashed Norgespris line. Tap a bar to read its price
 * (defaults to the current hour, or the cheapest window on other days).
 * Colours: neutral bars, sage = cheapest window, foreground = now; past hours faded.
 */
export function PriceChart({
  title,
  hours,
  now,
  norgespris,
  windowStart,
  windowEnd,
}: {
  title: string;
  hours: HourPrice[];
  /** ISO start of the current hour when it's in this chart. */
  now: string | null;
  norgespris: number | null;
  windowStart: string | null;
  windowEnd: string | null;
}) {
  const fallback = now ?? windowStart ?? hours[0]?.start ?? null;
  const [selected, setSelected] = useState<string | null>(null);
  const active = hours.find((h) => h.start === (selected ?? fallback)) ?? null;

  const values = hours.map((h) => h.nok);
  const lo = Math.min(0, ...values);
  const hi = Math.max(...values, norgespris ?? 0) * 1.08 || 1;
  const pct = (v: number) => ((v - lo) / (hi - lo)) * 100;
  const inWindow = (start: string) =>
    windowStart !== null && windowEnd !== null && start >= windowStart && start < windowEnd;

  return (
    <Card className="min-h-0 flex-1 gap-3 py-4">
      <CardContent className="flex h-full min-h-0 flex-col gap-3 px-5">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-lg font-medium">{title}</h3>
          {active && (
            <span className="text-base text-muted-foreground tabular-nums">
              kl. {formatHourRange(active.start)} ·{" "}
              <span className="font-medium text-foreground">{formatNok(active.nok)} kr</span>
            </span>
          )}
        </div>

        <div className="relative min-h-24 flex-1">
          {norgespris !== null && (
            <div
              className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-dashed border-muted-foreground/60"
              style={{ bottom: `${pct(norgespris)}%` }}
            >
              <span className="absolute right-0 -translate-y-1/2 rounded-full bg-card px-2 text-xs text-muted-foreground">
                Norgespris
              </span>
            </div>
          )}
          <div
            className="flex h-full items-end gap-0.5"
            role="list"
            aria-label={`Strømpris per time, ${title}`}
          >
            {hours.map((h) => {
              const isNow = h.start === now;
              const past = now !== null && h.start < now;
              const isActive = h.start === active?.start;
              return (
                <button
                  key={h.start}
                  type="button"
                  role="listitem"
                  onClick={() => setSelected(h.start)}
                  aria-label={`kl. ${formatHourRange(h.start)}: ${formatNok(h.nok)} kr per kWh`}
                  className="flex h-full flex-1 items-end"
                >
                  <span
                    className={cn(
                      "block w-full rounded-t-[3px] transition-colors duration-300",
                      isNow ? "bg-foreground" : inWindow(h.start) ? "bg-sage" : "bg-muted-foreground/40",
                      past && "opacity-40",
                      selected !== null &&
                        isActive &&
                        !isNow &&
                        "outline-2 outline-offset-1 outline-foreground/50",
                    )}
                    style={{ height: `${Math.max(pct(h.nok), 1.5)}%` }}
                  />
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex text-sm text-muted-foreground tabular-nums" aria-hidden>
          {hours.map((h) => (
            <span key={h.start} className="flex-1 text-center">
              {osloHour(h.start) % 6 === 0 ? String(osloHour(h.start)).padStart(2, "0") : ""}
            </span>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
