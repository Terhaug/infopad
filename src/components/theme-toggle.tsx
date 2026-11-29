"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";
import { softButton } from "@/components/refresh-button";
import { Button } from "@/components/ui/button";
import { nextScheduledSwitch, parseOverride, resolveTheme, THEME_STORAGE_KEY, type Theme } from "@/lib/theme";

const listeners = new Set<() => void>();

function readOverride() {
  try {
    return parseOverride(localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return null;
  }
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  // Re-check every 30 s so the schedule (18:00 / 08:00) and expired overrides take effect.
  const id = setInterval(onChange, 30_000);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    clearInterval(id);
    window.removeEventListener("storage", onChange);
  };
}

const getSnapshot = (): Theme => resolveTheme(new Date(), readOverride());
const getServerSnapshot = (): Theme | null => null;

/** Light/dark toggle. Overrides the automatic schedule until its next switch. */
export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    if (theme) document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  if (!theme) return <div className="h-10 w-24" aria-hidden />;

  const next: Theme = theme === "dark" ? "light" : "dark";
  const toggle = () => {
    try {
      localStorage.setItem(
        THEME_STORAGE_KEY,
        JSON.stringify({ theme: next, until: nextScheduledSwitch(new Date()).getTime() }),
      );
    } catch {
      // storage unavailable: nothing to persist
    }
    listeners.forEach((l) => l());
  };

  return (
    <Button
      variant="ghost"
      size="lg"
      className={softButton}
      onClick={toggle}
      aria-label={next === "light" ? "Bytt til lyst tema" : "Bytt til mørkt tema"}
    >
      {next === "light" ? <Sun className="size-4" /> : <Moon className="size-4" />}
      {/* Icon only in portrait, where the header is narrow (aria-label still names it). */}
      <span className="portrait:hidden">{next === "light" ? "Lys" : "Mørk"}</span>
    </Button>
  );
}
