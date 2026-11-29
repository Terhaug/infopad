import "server-only";

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

/** MET accepts at most 4 decimals; more precision is also unnecessary for weather. */
export function roundCoord(value: number): number {
  return Math.round(value * 10_000) / 10_000;
}

export function homeLocation(): { lat: number; lon: number } {
  const lat = Number(required("HOME_LAT"));
  const lon = Number(required("HOME_LON"));
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    throw new Error("HOME_LAT / HOME_LON must be numbers");
  }
  return { lat: roundCoord(lat), lon: roundCoord(lon) };
}

export function metUserAgent(): string {
  return required("MET_USER_AGENT");
}

export function enturClientName(): string {
  return process.env.ENTUR_CLIENT_NAME?.trim() || "privat-infopad";
}
