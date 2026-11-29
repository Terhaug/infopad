"use client";

import { Lightbulb, LightbulbOff } from "lucide-react";
import { lightsSummary, type MockLight } from "@/lib/controls/mock";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ControlCard, MockBanner } from "./control-card";

/** Lighting (MOCKED until Home Assistant): on/off and brightness per room. State lives only in the browser. */
export function MockLights({
  lights,
  onChange,
  minimized,
  onRestore,
}: {
  lights: MockLight[];
  onChange: (lights: MockLight[]) => void;
  minimized: boolean;
  onRestore: () => void;
}) {
  const update = (id: string, patch: Partial<MockLight>) =>
    onChange(lights.map((l) => (l.id === id ? { ...l, ...patch } : l)));

  if (minimized) {
    return (
      <MinimizedTile title="Lys" summary={lightsSummary(lights)} onClick={onRestore}>
        <Lightbulb className="size-5 text-wx-sun" aria-hidden />
      </MinimizedTile>
    );
  }

  return (
    <ControlCard
      title="Lys"
      mocked
      action={
        <button
          type="button"
          onClick={() => onChange(lights.map((l) => ({ ...l, on: false })))}
          className="rounded-full bg-secondary px-3 py-1 text-sm text-muted-foreground"
        >
          Alle av
        </button>
      }
    >
      <ul className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto">
        {lights.map((light) => (
          <li key={light.id} className="flex flex-col gap-2 rounded-lg bg-secondary/60 px-4 py-3">
            <div className="flex items-center gap-3">
              {light.on ? (
                <Lightbulb className="size-5 text-wx-sun" aria-hidden />
              ) : (
                <LightbulbOff className="size-5 text-muted-foreground" aria-hidden />
              )}
              <span className="flex-1 text-lg">{light.room}</span>
              <span className="text-sm text-muted-foreground tabular-nums">
                {light.on ? `${light.brightness} %` : "Av"}
              </span>
              <Switch
                checked={light.on}
                label={`Lys ${light.room}`}
                onChange={(on) => update(light.id, { on })}
              />
            </div>
            {light.on && (
              <input
                type="range"
                min={1}
                max={100}
                value={light.brightness}
                aria-label={`Lysstyrke ${light.room}`}
                onChange={(e) => update(light.id, { brightness: Number(e.target.value) })}
                className="h-2 w-full cursor-pointer accent-alert"
              />
            )}
          </li>
        ))}
      </ul>
    </ControlCard>
  );
}

export function Switch({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-8 w-14 shrink-0 rounded-full transition-colors duration-300",
        checked ? "bg-sage" : "bg-muted-foreground/30",
      )}
    >
      <span
        className={cn(
          "absolute top-1 left-1 size-6 rounded-full bg-card shadow-sm transition-transform duration-300",
          checked && "translate-x-6",
        )}
      />
    </button>
  );
}

/** A shrunk widget while another one is expanded: one line, tap to go back to the normal view. */
export function MinimizedTile({
  title,
  summary,
  onClick,
  children,
}: {
  title: string;
  summary: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-w-0 flex-1 items-center gap-3 rounded-lg bg-card px-4 py-3 text-left shadow-card outline-2 outline-offset-[-2px] outline-alert/40 outline-dashed landscape:flex-none"
    >
      {children}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">{title}</span>
        <span className="truncate text-lg">{summary}</span>
      </span>
      <MockBanner compact />
    </button>
  );
}
