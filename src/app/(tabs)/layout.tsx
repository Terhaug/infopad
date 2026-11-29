import { AutoRefresh } from "@/components/auto-refresh";
import { Clock } from "@/components/clock";
import { TabBar } from "@/components/tab-bar";
import { ThemeToggle } from "@/components/theme-toggle";
import { REFRESH } from "@/config/infopad";

/**
 * Shared frame for all tabs: clock/date, tab bar (hidden with one tab) and auto refresh.
 * Fills exactly one screen on tablets (md+); scrolls on phones.
 */
export default function TabsLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col gap-4 p-4 md:h-dvh md:overflow-hidden md:p-5">
      <header className="flex items-center justify-between gap-4">
        <Clock />
        <div className="flex items-center gap-3">
          <TabBar />
          <ThemeToggle />
        </div>
      </header>
      <main className="min-h-0 flex-1">{children}</main>
      <AutoRefresh
        intervalSeconds={REFRESH.clientIntervalSeconds}
        quietStart={REFRESH.quietHours.start}
        quietEnd={REFRESH.quietHours.end}
      />
    </div>
  );
}
