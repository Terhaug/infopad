/**
 * True when a cached response (by its Date header) is older than `maxAgeSeconds`.
 * A missing or unparsable Date counts as fresh (nothing to compare with).
 */
export function isTooOld(dateHeader: string | null, now: number, maxAgeSeconds: number): boolean {
  if (!dateHeader) return false;
  const produced = new Date(dateHeader).getTime();
  if (Number.isNaN(produced)) return false;
  return now - produced > maxAgeSeconds * 1000;
}
