"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { isWithinHours } from "@/lib/time";

/**
 * Re-renders the page on the server every `intervalSeconds`. Each widget reads from
 * its own cache, so only stale sources are actually fetched again.
 * Paused during quiet hours [quietStart, quietEnd) and while the tab is hidden.
 */
export function AutoRefresh({
  intervalSeconds,
  quietStart,
  quietEnd,
}: {
  intervalSeconds: number;
  quietStart: number;
  quietEnd: number;
}) {
  const router = useRouter();

  useEffect(() => {
    const tick = () => {
      if (document.visibilityState !== "visible") return;
      if (isWithinHours(new Date(), { start: quietStart, end: quietEnd })) return;
      router.refresh();
    };
    const id = setInterval(tick, intervalSeconds * 1000);
    const onVisible = () => {
      if (document.visibilityState === "visible") tick();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [router, intervalSeconds, quietStart, quietEnd]);

  return null;
}
