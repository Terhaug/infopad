import type { ReactNode } from "react";
import { RefreshButton } from "@/components/refresh-button";
import { formatClock } from "@/lib/time";

/** Common frame for a dashboard widget: title on top, "Oppdatert HH:MM" + "Oppdater" button below the content. */
export function WidgetShell({
  title,
  action,
  updatedAt,
  children,
}: {
  title: string;
  action: () => Promise<void>;
  updatedAt?: string;
  children: ReactNode;
}) {
  return (
    <section className="flex min-h-0 flex-col gap-3">
      <h2 className="pl-1 text-sm font-medium tracking-[0.18em] text-muted-foreground uppercase">{title}</h2>
      {children}
      <footer className="flex items-center justify-end gap-3">
        {updatedAt && (
          <span className="text-sm text-muted-foreground tabular-nums">
            Oppdatert {formatClock(updatedAt)}
          </span>
        )}
        <RefreshButton action={action} />
      </footer>
    </section>
  );
}

export function WidgetError({ message }: { message: string }) {
  return (
    <div className="rounded-lg bg-destructive/10 p-5 text-lg text-destructive shadow-card">
      {message} Prøver igjen automatisk.
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-card/70 ${className ?? ""}`} />;
}
