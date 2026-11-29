import { DARK_HOURS, TIME_ZONE } from "@/config/infopad";
import { isWithinHours, osloHour } from "@/lib/time";

export type Theme = "light" | "dark";

/** A manual choice from the toggle, valid until `until` (epoch ms). */
export type ThemeOverride = { theme: Theme; until: number };

export const THEME_STORAGE_KEY = "infopad-theme-override";

const HOUR_MS = 60 * 60 * 1000;

export function scheduledTheme(now: Date): Theme {
  return isWithinHours(now, DARK_HOURS) ? "dark" : "light";
}

export function resolveTheme(now: Date, override: ThemeOverride | null): Theme {
  if (override && override.until > now.getTime()) return override.theme;
  return scheduledTheme(now);
}

/**
 * The next time the schedule switches (start or end of DARK_HOURS, Oslo time).
 * Oslo's UTC offset is whole hours, so stepping whole UTC hours hits local hours exactly (DST-safe).
 */
export function nextScheduledSwitch(now: Date): Date {
  let t = Math.floor(now.getTime() / HOUR_MS) * HOUR_MS + HOUR_MS;
  for (let i = 0; i < 48; i++, t += HOUR_MS) {
    const hour = osloHour(t);
    if (hour === DARK_HOURS.start || hour === DARK_HOURS.end) return new Date(t);
  }
  return new Date(now.getTime() + 12 * HOUR_MS); // unreachable with a valid config
}

export function parseOverride(raw: string | null): ThemeOverride | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<ThemeOverride>;
    if ((value.theme === "light" || value.theme === "dark") && typeof value.until === "number") {
      return { theme: value.theme, until: value.until };
    }
  } catch {
    // ignore malformed storage
  }
  return null;
}

/**
 * Inline script for <head>: sets the `dark` class before first paint (no light/dark flash).
 * Must stay self-contained (no imports); mirrors resolveTheme above.
 */
export const THEME_INIT_SCRIPT = `(function(){var d=document.documentElement;try{var s=${DARK_HOURS.start},e=${DARK_HOURS.end};var h=Number(new Intl.DateTimeFormat("nb-NO",{hour:"numeric",hourCycle:"h23",timeZone:${JSON.stringify(TIME_ZONE)}}).format(new Date()))%24;var dark=s<e?(h>=s&&h<e):(h>=s||h<e);var o=JSON.parse(localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)})||"null");if(o&&typeof o.until==="number"&&o.until>Date.now()&&(o.theme==="dark"||o.theme==="light"))dark=o.theme==="dark";d.classList.toggle("dark",dark);}catch(x){d.classList.add("dark");}})();`;
