/**
 * MOCK DATA for the Kontroller tab: shows how lighting and heating will look before Home Assistant
 * is connected (Milestone 6). Nothing here talks to real devices. Replace with HA entities later.
 */

export type MockLight = { id: string; room: string; on: boolean; brightness: number };
export type MockZone = { id: string; room: string; kind: string; current: number; target: number };

export const MOCK_LIGHTS: MockLight[] = [
  { id: "stue", room: "Stue", on: true, brightness: 70 },
  { id: "kjokken", room: "Kjøkken", on: true, brightness: 100 },
  { id: "gang", room: "Gang", on: false, brightness: 40 },
  { id: "soverom", room: "Soverom", on: false, brightness: 30 },
];

export const MOCK_ZONES: MockZone[] = [
  { id: "stue", room: "Stue", kind: "Varmepumpe", current: 21.5, target: 22 },
  { id: "bad", room: "Bad", kind: "Gulvvarme", current: 23, target: 24 },
  { id: "soverom", room: "Soverom", kind: "Panelovn", current: 18, target: 18 },
];

/** Setpoint step and limits (typical for HA climate entities). */
export const HEAT_STEP = 0.5;
export const HEAT_MIN = 5;
export const HEAT_MAX = 28;

export function stepTarget(target: number, direction: 1 | -1): number {
  return Math.min(HEAT_MAX, Math.max(HEAT_MIN, Math.round((target + direction * HEAT_STEP) * 2) / 2));
}

export function lightsSummary(lights: MockLight[]): string {
  const on = lights.filter((l) => l.on).length;
  return on === 0 ? "Alle av" : `${on} av ${lights.length} på`;
}
