"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Wall screen stays glanceable: on any tab other than Hjem, go back to Hjem after
 * `afterSeconds` without a touch, tap or key press.
 */
export function ReturnHome({ afterSeconds }: { afterSeconds: number }) {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (pathname === "/") return;
    let id = setTimeout(() => router.replace("/"), afterSeconds * 1000);
    const reset = () => {
      clearTimeout(id);
      id = setTimeout(() => router.replace("/"), afterSeconds * 1000);
    };
    const events = ["pointerdown", "keydown", "wheel"] as const;
    events.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    return () => {
      clearTimeout(id);
      events.forEach((e) => window.removeEventListener(e, reset));
    };
  }, [pathname, router, afterSeconds]);

  return null;
}
