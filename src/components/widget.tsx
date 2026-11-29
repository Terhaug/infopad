import type { ReactNode } from "react";
import { Freshness } from "@/components/freshness";
import { RefreshButton } from "@/components/refresh-button";

/**
 * Common frame for a dashboard widget: title on top, "Oppdatert HH:MM" + "Oppdater" button below
 * the content. The content is dimmed when the data is older than `staleAfterSeconds`.
 */
export function WidgetShell({
  title,
  action,
  updatedAt,
  staleAfterSeconds,
  children,
}: {
  title: string;
  action: () => Promise<void>;
  updatedAt?: string;
  staleAfterSeconds: number;
  children: ReactNode;
}) {
  return (
    <section className="flex min-h-0 flex-col gap-3">
      <h2 className="pl-1 text-sm font-medium tracking-[0.18em] text-muted-foreground uppercase">{title}</h2>
      <Freshness
        updatedAt={updatedAt}
        staleAfterSeconds={staleAfterSeconds}
        actions={<RefreshButton action={action} />}
      >
        {children}
      </Freshness>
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
