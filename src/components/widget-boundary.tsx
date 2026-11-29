"use client";

import { catchError, type ErrorInfo } from "next/error";
import { RotateCw } from "lucide-react";
import { useEffect } from "react";
import { softButton } from "@/components/refresh-button";
import { Button } from "@/components/ui/button";

const AUTO_RETRY_SECONDS = 60;

/**
 * Error boundary per widget for unexpected render errors (fetch errors are handled inside
 * the widgets). The rest of the dashboard keeps working; the widget retries by itself.
 */
function WidgetFallback({ title }: { title: string }, { error, retry }: ErrorInfo) {
  useEffect(() => {
    console.error(`Widget "${title}" crashed`, error);
    const id = setInterval(() => {
      if (document.visibilityState === "visible") retry();
    }, AUTO_RETRY_SECONDS * 1000);
    return () => clearInterval(id);
  }, [title, error, retry]);

  return (
    <section className="flex min-h-0 flex-col gap-3">
      <h2 className="pl-1 text-sm font-medium tracking-[0.18em] text-muted-foreground uppercase">{title}</h2>
      <div className="rounded-lg bg-destructive/10 p-5 text-lg text-destructive shadow-card">
        Noe gikk galt i denne delen. Prøver igjen automatisk.
      </div>
      <footer className="flex justify-end">
        <Button variant="ghost" size="lg" className={softButton} onClick={() => retry()}>
          <RotateCw className="size-4" />
          Prøv igjen
        </Button>
      </footer>
    </section>
  );
}

export const WidgetBoundary = catchError(WidgetFallback);
