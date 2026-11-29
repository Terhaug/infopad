import { Sun } from "lucide-react";
import { unstable_rethrow } from "next/navigation";
import { connection } from "next/server";
import { getSun, homePlace } from "@/lib/met/client";
import { sunTimes, type SunTimes as Times } from "@/lib/met/sunrise";
import { formatClock } from "@/lib/time";

/** "☀ 08:46 – 15:23" under the date. Renders nothing if MET is unavailable (not important enough for an error). */
export async function SunTimes() {
  await connection();
  const sun = await loadSun();
  if (!sun?.sunrise || !sun.sunset) return null;
  return (
    <span className="flex items-center gap-1.5 text-base text-muted-foreground tabular-nums">
      <Sun className="size-4 text-wx-sun" aria-hidden />
      <span className="sr-only">Soloppgang og solnedgang:</span>
      {formatClock(sun.sunrise)} – {formatClock(sun.sunset)}
    </span>
  );
}

async function loadSun(): Promise<Times | null> {
  try {
    return sunTimes((await getSun(homePlace(), new Date())).data);
  } catch (error) {
    unstable_rethrow(error);
    console.error("Sunrise failed", error);
    return null;
  }
}
