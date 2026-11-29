/** MET Sunrise 3.0 (`/sunrise/3.0/sun`), only the parts we use. */
export type RawSun = {
  properties: {
    sunrise?: { time: string | null };
    sunset?: { time: string | null };
  };
};

export type SunTimes = {
  /** ISO time, or null when the sun does not rise that day (polar night / midnight sun). */
  sunrise: string | null;
  sunset: string | null;
};

export function sunTimes(raw: RawSun): SunTimes {
  return {
    sunrise: validTime(raw.properties?.sunrise?.time),
    sunset: validTime(raw.properties?.sunset?.time),
  };
}

function validTime(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}
