"use client";

import { WifiOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { useOffline } from "next/offline";
import { useEffect, useRef } from "react";

/**
 * "Ingen nettilgang" while offline (browser offline event or a failed refresh, via Next's
 * experimental useOffline). The last data stays on screen; when the connection is back
 * the page refreshes right away instead of waiting for the next tick.
 */
export function OfflineBanner() {
  const offline = useOffline();
  const router = useRouter();
  const wasOffline = useRef(false);

  useEffect(() => {
    if (wasOffline.current && !offline) router.refresh();
    wasOffline.current = offline;
  }, [offline, router]);

  if (!offline) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-0 bottom-5 z-50 flex animate-in justify-center duration-500 fade-in"
    >
      <div className="flex items-center gap-2 rounded-full bg-card px-5 py-2.5 text-lg text-alert shadow-card">
        <WifiOff className="size-5" aria-hidden />
        Ingen nettilgang – viser sist hentede data
      </div>
    </div>
  );
}
