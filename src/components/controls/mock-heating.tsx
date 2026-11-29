"use client";

import { Minus, Plus, Thermometer } from "lucide-react";
import { stepTarget, type MockZone } from "@/lib/controls/mock";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ControlCard } from "./control-card";
import { MinimizedTile } from "./mock-lights";

const temp = new Intl.NumberFormat("nb-NO", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Heating (MOCKED until Home Assistant): current temperature and setpoint per zone. */
export function MockHeating({
  zones,
  onChange,
  minimized,
  onRestore,
}: {
  zones: MockZone[];
  onChange: (zones: MockZone[]) => void;
  minimized: boolean;
  onRestore: () => void;
}) {
  const step = (id: string, direction: 1 | -1) =>
    onChange(zones.map((z) => (z.id === id ? { ...z, target: stepTarget(z.target, direction) } : z)));

  if (minimized) {
    const first = zones[0];
    return (
      <MinimizedTile
        title="Varme"
        summary={
          first ? `${first.room} ${temp.format(first.current)}° · ${zones.length} soner` : "Ingen soner"
        }
        onClick={onRestore}
      >
        <Thermometer className="size-5 text-warm" aria-hidden />
      </MinimizedTile>
    );
  }

  return (
    <ControlCard title="Varme" mocked>
      <ul className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto">
        {zones.map((zone) => {
          const heating = zone.target > zone.current;
          return (
            <li key={zone.id} className="flex items-center gap-3 rounded-lg bg-secondary/60 px-4 py-3">
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="text-lg">{zone.room}</span>
                <span className="text-sm text-muted-foreground">
                  {zone.kind} · nå {temp.format(zone.current)}°
                  {heating && <span className="text-warm"> · varmer</span>}
                </span>
              </div>
              <StepButton label={`Senk ${zone.room}`} onClick={() => step(zone.id, -1)}>
                <Minus className="size-5" />
              </StepButton>
              <span
                className={cn("w-16 text-center text-2xl font-light tabular-nums", heating && "text-warm")}
                aria-label={`Ønsket temperatur ${zone.room}`}
              >
                {temp.format(zone.target)}°
              </span>
              <StepButton label={`Øk ${zone.room}`} onClick={() => step(zone.id, 1)}>
                <Plus className="size-5" />
              </StepButton>
            </li>
          );
        })}
      </ul>
    </ControlCard>
  );
}

function StepButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex size-11 shrink-0 items-center justify-center rounded-full bg-card shadow-card active:scale-95"
    >
      {children}
    </button>
  );
}
