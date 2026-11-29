import { describe, expect, it } from "vitest";
import { METEOCONS } from "@/components/weather/meteocons.generated";
import { meteoconFor } from "./icon-map";
import { SYMBOL_NAMES_NB } from "./symbol-names";

// Symbols with day/night/polartwilight variants (from MET's legend: Variants = 1).
const VARIANT_BASES = Object.keys(SYMBOL_NAMES_NB).filter(
  (s) => ["clearsky", "fair", "partlycloudy"].includes(s) || s.includes("showers"),
);

describe("meteoconFor", () => {
  it("maps every MET symbol (all variants) to an existing icon", () => {
    const symbols = Object.keys(SYMBOL_NAMES_NB).flatMap((base) =>
      VARIANT_BASES.includes(base) ? [`${base}_day`, `${base}_night`, `${base}_polartwilight`] : [base],
    );
    const missing = symbols.filter((s) => !METEOCONS[meteoconFor(s)]);
    expect(missing).toEqual([]);
  });

  it("maps typical symbols sensibly", () => {
    expect(meteoconFor("clearsky_night")).toBe("clear-night");
    expect(meteoconFor("fair_day")).toBe("partly-cloudy-day");
    expect(meteoconFor("cloudy")).toBe("overcast");
    expect(meteoconFor("lightrainshowers_day")).toBe("partly-cloudy-day-drizzle");
    expect(meteoconFor("heavysnow")).toBe("snow");
    expect(meteoconFor("lightssleetshowersandthunder_night")).toBe("thunderstorms-night-rain");
    expect(meteoconFor("rainandthunder")).toBe("thunderstorms-rain");
    expect(meteoconFor("clearsky_polartwilight")).toBe("clear-day");
  });
});
