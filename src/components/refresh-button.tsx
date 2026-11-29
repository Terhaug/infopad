"use client";

import { RefreshCw } from "lucide-react";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Soft pill button used in the dashboard chrome (refresh, theme). */
export const softButton =
  "h-10 rounded-full bg-card px-4 text-base text-muted-foreground shadow-card transition-colors duration-500 hover:bg-accent hover:text-foreground";

/** "Oppdater" button that runs a Server Action and spins while it's in flight. */
export function RefreshButton({
  action,
  label = "Oppdater",
}: {
  action: () => Promise<void>;
  label?: string;
}) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="ghost"
      size="lg"
      className={softButton}
      disabled={pending}
      onClick={() => startTransition(() => action())}
    >
      <RefreshCw className={cn("size-4", pending && "animate-spin")} />
      {label}
    </Button>
  );
}
