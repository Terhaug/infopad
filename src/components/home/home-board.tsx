"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { CALENDAR } from "@/config/infopad";
import { cn } from "@/lib/utils";

type HomeExpand = { expanded: boolean; expand: () => void; collapse: () => void };
const Ctx = createContext<HomeExpand>({ expanded: false, expand: () => {}, collapse: () => {} });
export const useHomeExpand = () => useContext(Ctx);

/**
 * Hjem layout. Normal: departures with the compact calendar under them, weather beside.
 * Expanded (tap the calendar): the week view takes the page and departures + weather shrink to
 * one-line tiles. Back: "Lukk", tapping a tile, Escape, or automatically after a while without touch
 * so the wall screen always returns to the normal Hjem.
 */
export function HomeBoard({
  departures,
  weather,
  calendar,
  departuresTile,
  weatherTile,
}: {
  departures: ReactNode;
  weather: ReactNode;
  calendar: ReactNode;
  departuresTile: ReactNode;
  weatherTile: ReactNode;
}) {
  const [expanded, setExpanded] = useState(false);
  const collapse = () => setExpanded(false);

  useEffect(() => {
    if (!expanded) return;
    let id = setTimeout(() => setExpanded(false), CALENDAR.autoCloseSeconds * 1000);
    const reset = () => {
      clearTimeout(id);
      id = setTimeout(() => setExpanded(false), CALENDAR.autoCloseSeconds * 1000);
    };
    const onKey = (e: KeyboardEvent) => (e.key === "Escape" ? setExpanded(false) : reset());
    window.addEventListener("pointerdown", reset);
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(id);
      window.removeEventListener("pointerdown", reset);
      window.removeEventListener("keydown", onKey);
    };
  }, [expanded]);

  return (
    <Ctx.Provider value={{ expanded, expand: () => setExpanded(true), collapse }}>
      {expanded ? (
        <div className="grid h-full min-h-0 gap-4 portrait:grid-rows-[minmax(0,1fr)_auto] landscape:grid-cols-[minmax(0,1fr)_17rem]">
          {calendar}
          <div className="flex min-h-0 gap-3 landscape:flex-col">
            {departuresTile}
            {weatherTile}
          </div>
        </div>
      ) : (
        <div className="grid h-full min-h-0 gap-5 portrait:grid-rows-[auto_1fr] landscape:grid-cols-[1.15fr_1fr]">
          <div className={cn("flex min-h-0 flex-col gap-4")}>
            {departures}
            {calendar}
          </div>
          {weather}
        </div>
      )}
    </Ctx.Provider>
  );
}

/** One-line summary of a widget while the calendar is expanded. Tap: back to the normal view. */
export function ShrunkTile({ title, summary, icon }: { title: string; summary: string; icon: ReactNode }) {
  const { collapse } = useHomeExpand();
  return (
    <button
      type="button"
      onClick={collapse}
      className="flex min-w-0 flex-1 items-center gap-3 rounded-lg bg-card px-4 py-3 text-left shadow-card landscape:flex-none"
    >
      {icon}
      <span className="flex min-w-0 flex-col">
        <span className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">{title}</span>
        <span className="truncate text-lg tabular-nums">{summary}</span>
      </span>
    </button>
  );
}
