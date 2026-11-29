import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/** Card frame for a widget on the Kontroller tab: small letter-spaced title, optional action. */
export function ControlCard({
  title,
  action,
  mocked = false,
  className,
  children,
}: {
  title: string;
  action?: ReactNode;
  /** Mock data: dashed outline + banner, so nobody mistakes it for real devices. */
  mocked?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Card
      className={cn(
        "relative flex min-h-0 flex-col gap-3 px-5 py-4",
        mocked && "outline-2 outline-offset-[-2px] outline-alert/40 outline-dashed",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-medium tracking-[0.18em] text-muted-foreground uppercase">{title}</h2>
        {action}
      </div>
      {mocked && <MockBanner />}
      {children}
    </Card>
  );
}

export function MockBanner({ compact = false }: { compact?: boolean }) {
  return (
    <div
      role="note"
      className={cn(
        "rounded-full bg-alert/12 text-center font-medium text-alert",
        compact ? "px-2 py-0.5 text-xs" : "px-3 py-1 text-sm",
      )}
    >
      {compact ? "Mock" : "Mockdata · ikke koblet til Home Assistant ennå"}
    </div>
  );
}
