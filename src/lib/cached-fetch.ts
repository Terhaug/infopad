import "server-only";
import { isTooOld } from "./cache-age";

/**
 * fetch() through Next's fetch cache (persists across serverless instances on Vercel).
 *
 * The cache is stale-while-revalidate: after a quiet period (e.g. the 00–05 refresh pause) the
 * first request would get a copy that is hours old while a fresh one is fetched in the background.
 * If the cached copy is older than 2 × `revalidate`, fetch fresh data for this request instead.
 * (For MET this is always allowed: data that old is long past its Expires.)
 */
export async function cachedFetch(
  url: string,
  init: RequestInit,
  { revalidate, tags }: { revalidate: number; tags: string[] },
): Promise<Response> {
  const res = await fetch(url, { ...init, cache: "force-cache", next: { revalidate, tags } });
  if (res.ok && isTooOld(res.headers.get("date"), Date.now(), revalidate * 2)) {
    return fetch(url, { ...init, cache: "no-store" });
  }
  return res;
}
