import { isWithinHours } from "./time";

/** Age of `updatedAt` in seconds; null when it is missing or unparsable. */
export function ageSeconds(updatedAt: string | undefined, now: number): number | null {
  if (!updatedAt) return null;
  const t = new Date(updatedAt).getTime();
  return Number.isNaN(t) ? null : (now - t) / 1000;
}

/** True when the data is older than `maxAgeSeconds`. Unknown age counts as fresh. */
export function isStale(updatedAt: string | undefined, now: number, maxAgeSeconds: number): boolean {
  const age = ageSeconds(updatedAt, now);
  return age !== null && age > maxAgeSeconds;
}

/**
 * Nightly safety reload: during `hour` (Oslo time), once per night. A page loaded less than
 * an hour ago was already reloaded this night (or just opened), so it is left alone.
 */
export function shouldNightlyReload(now: number, loadedAt: number, hour: number): boolean {
  return isWithinHours(now, { start: hour, end: (hour + 1) % 24 }) && now - loadedAt > 60 * 60 * 1000;
}

/** A new deployment is live when the server reports a different build than the one running here. */
export function isNewBuild(current: string, served: unknown): boolean {
  return current !== "dev" && typeof served === "string" && served !== "" && served !== current;
}
