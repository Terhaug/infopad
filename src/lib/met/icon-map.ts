/**
 * Maps a MET symbol_code (e.g. "lightrainshowers_day") to a Meteocons icon name.
 * Pattern-based so MET's spelling quirks ("lightssleetshowersandthunder") are covered.
 */
export function meteoconFor(symbol: string): string {
  const match = symbol.match(/^(.*?)(?:_(day|night|polartwilight))?$/);
  const base = match?.[1] ?? symbol;
  const v = match?.[2] === "night" ? "night" : "day";

  switch (base) {
    case "clearsky":
      return `clear-${v}`;
    case "fair":
      return `partly-cloudy-${v}`;
    case "partlycloudy":
      return `overcast-${v}`;
    case "cloudy":
      return "overcast";
    case "fog":
      return "fog";
  }

  const type = base.includes("snow") ? "snow" : base.includes("sleet") ? "sleet" : "rain";
  const light = base.startsWith("light");
  const showers = base.includes("showers");

  if (base.includes("thunder")) {
    const kind = type === "snow" ? "snow" : "rain";
    return showers ? `thunderstorms-${v}-${kind}` : `thunderstorms-${kind}`;
  }
  if (showers) return `partly-cloudy-${v}-${type === "rain" && light ? "drizzle" : type}`;
  if (type === "rain") return light ? "drizzle" : "rain";
  return type;
}
