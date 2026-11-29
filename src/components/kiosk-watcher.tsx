"use client";

import { useEffect } from "react";
import { KIOSK } from "@/config/infopad";
import { isNewBuild, shouldNightlyReload } from "@/lib/kiosk";

const BUILD_ID = process.env.INFOPAD_BUILD_ID ?? "dev";
const RELOAD_GUARD_KEY = "infopad-reloaded-for";

/** Build the server currently serves, or null when it can't be reached (never reload then). */
async function servedBuild(): Promise<string | null> {
  try {
    const res = await fetch("/api/version", { cache: "no-store" });
    if (!res.ok) return null;
    const body = (await res.json()) as { build?: unknown };
    return typeof body.build === "string" ? body.build : null;
  } catch {
    return null;
  }
}

/**
 * Keeps a wall tablet healthy without anyone touching it:
 * - reloads when a new version is deployed (checked every few minutes),
 * - reloads once a night (KIOSK.nightlyReloadHour) to clear memory leaks,
 * - keeps the screen on with the Wake Lock API where supported.
 * Only reloads after confirming the server is reachable, so it never trades the dashboard
 * for the browser's offline error page.
 */
export function KioskWatcher() {
  useEffect(() => {
    const loadedAt = Date.now();

    const checkVersion = async () => {
      if (document.visibilityState !== "visible") return;
      const served = await servedBuild();
      if (!isNewBuild(BUILD_ID, served)) return;
      // Guard against a reload loop if the new page somehow still reports the old build.
      try {
        if (sessionStorage.getItem(RELOAD_GUARD_KEY) === served) return;
        sessionStorage.setItem(RELOAD_GUARD_KEY, served!);
      } catch {
        // no sessionStorage: reload anyway
      }
      window.location.reload();
    };

    const checkNightly = async () => {
      if (!shouldNightlyReload(Date.now(), loadedAt, KIOSK.nightlyReloadHour)) return;
      if ((await servedBuild()) !== null) window.location.reload();
    };

    const versionId = setInterval(checkVersion, KIOSK.versionCheckSeconds * 1000);
    const nightlyId = setInterval(checkNightly, 60_000);

    let wakeLock: WakeLockSentinel | null = null;
    const requestWakeLock = async () => {
      if (!("wakeLock" in navigator) || document.visibilityState !== "visible") return;
      if (wakeLock && !wakeLock.released) return;
      try {
        wakeLock = await navigator.wakeLock.request("screen");
      } catch {
        // not allowed (e.g. battery saver): the kiosk app's own "keep screen on" covers it
      }
    };
    // The lock is released whenever the page is hidden; take it again when visible.
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        void requestWakeLock();
        void checkVersion();
      }
    };
    void requestWakeLock();
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      clearInterval(versionId);
      clearInterval(nightlyId);
      document.removeEventListener("visibilitychange", onVisible);
      void wakeLock?.release().catch(() => {});
    };
  }, []);

  return null;
}
