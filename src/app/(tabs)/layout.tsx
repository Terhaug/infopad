import { Suspense } from "react";
import { AutoRefresh } from "@/components/auto-refresh";
import { KioskWatcher } from "@/components/kiosk-watcher";
import { MiniPlayer } from "@/components/music/mini-player";
import { OfflineBanner } from "@/components/offline-banner";
import { ReturnHome } from "@/components/return-home";
import { SunTimes } from "@/components/sun-times";
import { Clock } from "@/components/clock";
import { TabBar } from "@/components/tab-bar";
import { ThemeToggle } from "@/components/theme-toggle";
import { DevicesLink } from "@/components/access/devices-link";
import { FitFrame } from "@/components/fit-screen";
import { KIOSK, REFRESH } from "@/config/infopad";

/**
 * Shared frame for all tabs: clock/date/sun times, tab bar (hidden with one tab), auto refresh,
 * kiosk helpers (reload after deploy, nightly reload, wake lock) and the offline banner.
 * Fills exactly one screen on tablets (md+), shrinking to fit if needed; scrolls on phones.
 */
export default function TabsLayout({ children }: LayoutProps<"/">) {
  return (
    <FitFrame className="flex min-h-dvh flex-col gap-4 p-4 md:h-dvh md:overflow-hidden md:p-5">
      <header className="flex items-center justify-between gap-4">
        <Clock>
          <Suspense fallback={null}>
            <SunTimes />
          </Suspense>
        </Clock>
        <div className="flex min-w-0 items-center gap-3">
          <MiniPlayer />
          <TabBar />
          <ThemeToggle />
          <DevicesLink />
        </div>
      </header>
      <main className="min-h-0 flex-1">{children}</main>
      <AutoRefresh
        intervalSeconds={REFRESH.clientIntervalSeconds}
        quietStart={REFRESH.quietHours.start}
        quietEnd={REFRESH.quietHours.end}
      />
      <KioskWatcher />
      <ReturnHome afterSeconds={KIOSK.returnHomeAfterSeconds} />
      <OfflineBanner />
    </FitFrame>
  );
}
