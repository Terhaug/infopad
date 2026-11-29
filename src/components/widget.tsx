import type { ReactNode } from "react";
import { Freshness } from "@/components/freshness";
import { RefreshButton } from "@/components/refresh-button";
import { cn } from "@/lib/utils";

/**
 * Common frame for a dashboard widget: title on top, "Oppdatert HH:MM" + "Oppdater" button below
 * the content. The content is dimmed when the data is older than `staleAfterSeconds`.
 */
export function WidgetShell({
  title,
  action,
  updatedAt,
  staleAfterSeconds,
  fill = false,
  children,
}: {
  title: string;
  action: () => Promise<void>;
  updatedAt?: string;
  staleAfterSeconds: number;
  /** Let the content take all available height (a widget that has a tab to itself). */
  fill?: boolean;
  children: ReactNode;
}) {
  return (
    <section className={cn("flex min-h-0 flex-col gap-3", fill && "h-full")}>
      <h2 className="pl-1 text-sm font-medium tracking-[0.18em] text-muted-foreground uppercase">{title}</h2>
      <Freshness
        updatedAt={updatedAt}
        staleAfterSeconds={staleAfterSeconds}
        fill={fill}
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
