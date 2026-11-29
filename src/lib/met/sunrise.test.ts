import { describe, expect, it } from "vitest";
import { formatClock } from "@/lib/time";
import { sunTimes } from "./sunrise";

describe("sunTimes", () => {
  it("parses MET's minute-precision times with offset", () => {
    const sun = sunTimes({
      properties: {
        sunrise: { time: "2026-11-29T08:46+01:00" },
        sunset: { time: "2026-11-29T15:23+01:00" },
      },
    });
    expect(formatClock(sun.sunrise!)).toBe("08:46");
    expect(formatClock(sun.sunset!)).toBe("15:23");
  });

  it("returns null when the sun never rises or sets", () => {
    expect(sunTimes({ properties: { sunrise: { time: null }, sunset: { time: null } } })).toEqual({
      sunrise: null,
      sunset: null,
    });
  });
});
