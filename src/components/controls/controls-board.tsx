"use client";

import { useEffect, useState } from "react";
import { MusicWidget, type SpotifyStatus } from "@/components/music/music-player";
import { MOCK_LIGHTS, MOCK_ZONES } from "@/lib/controls/mock";
import { cn } from "@/lib/utils";
import { MockHeating } from "./mock-heating";
import { MockLights } from "./mock-lights";

export type Expandable = "music";

/**
 * Kontroller tab: all controls on one page. Normal: music, lights and heating side by side.
 * Tapping the music player expands it; lights and heating shrink to one-line tiles. "Lukk",
 * tapping a shrunk tile or Escape goes back. The music widget keeps its place in the tree,
 * so expanding doesn't restart polling or lose state.
 */
export function ControlsBoard({
  spotify,
  notice,
  initialExpanded = null,
}: {
  spotify: SpotifyStatus;
  notice?: string;
  initialExpanded?: Expandable | null;
}) {
  const [expanded, setExpanded] = useState<Expandable | null>(initialExpanded);
  const [lights, setLights] = useState(MOCK_LIGHTS);
  const [zones, setZones] = useState(MOCK_ZONES);
  const collapse = () => setExpanded(null);

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setExpanded(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [expanded]);

  const minimized = expanded !== null;
  return (
    <div
      className={cn(
        "grid h-full min-h-0 gap-4",
        minimized
          ? "portrait:grid-rows-[minmax(0,1fr)_auto] landscape:grid-cols-[minmax(0,1fr)_17rem]"
          : "portrait:grid-rows-[auto_minmax(0,1fr)_minmax(0,1fr)] landscape:grid-cols-3",
      )}
    >
      <MusicWidget
        status={spotify}
        notice={notice}
        expanded={expanded === "music"}
        onExpand={() => setExpanded("music")}
        onCollapse={collapse}
      />
      <div className={minimized ? "flex min-h-0 gap-3 landscape:flex-col" : "contents"}>
        <MockLights lights={lights} onChange={setLights} minimized={minimized} onRestore={collapse} />
        <MockHeating zones={zones} onChange={setZones} minimized={minimized} onRestore={collapse} />
      </div>
    </div>
  );
}
