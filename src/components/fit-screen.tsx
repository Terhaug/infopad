"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";

/** Same breakpoint as the fluid scale in globals.css and the `md:` one-screen frame. */
const TABLET = "(min-width: 768px)";
const MIN_FIT = 0.7;
const STEP = 0.03;

/** Clipped text/elements that are meant to be cut off and don't count as overflow. */
const IGNORE = ".truncate, .sr-only, [data-fit-ignore], [data-fit-ignore] *";

function setFit(value: number) {
  document.documentElement.style.setProperty("--fit", String(value));
}

/** True when the page is wider/taller than the screen or a clipping box cuts off its content. */
function overflows(frame: HTMLElement): boolean {
  const doc = document.documentElement;
  if (doc.scrollWidth > window.innerWidth + 1 || doc.scrollHeight > window.innerHeight + 1) return true;
  for (const el of [frame, ...frame.querySelectorAll<HTMLElement>("*")]) {
    if (el.matches(IGNORE)) continue;
    const tall = el.scrollHeight > el.clientHeight + 1;
    const wide = el.scrollWidth > el.clientWidth + 1;
    if (!tall && !wide) continue;
    const style = getComputedStyle(el);
    const clipsY = style.overflowY === "hidden" || style.overflowY === "clip";
    const clipsX = style.overflowX === "hidden" || style.overflowX === "clip";
    if ((tall && clipsY) || (wide && clipsX)) return true;
  }
  return false;
}

/**
 * Safety net so every tab fits one tablet screen. The fluid root font size (globals.css) is
 * designed to fit, but the real device can differ: the kiosk browser's viewport (status/nav bars),
 * Android font size or browser text zoom, or more data than usual. If anything overflows, the
 * whole scale shrinks in small steps (`--fit`) until it fits. All steps run in one task, so
 * nothing flickers. Phones keep their normal size and scroll.
 */
function useFitScreen(frame: RefObject<HTMLElement | null>) {
  const pathname = usePathname();
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const tablet = window.matchMedia(TABLET);
    let timer: ReturnType<typeof setTimeout> | undefined;

    const fit = () => {
      let value = 1;
      setFit(value);
      if (!tablet.matches) return;
      while (value > MIN_FIT && overflows(el)) {
        value = Math.max(MIN_FIT, Math.round((value - STEP) * 100) / 100);
        setFit(value);
      }
    };
    const later = () => {
      clearTimeout(timer);
      timer = setTimeout(fit, 300);
    };

    fit();
    // New data (auto refresh), calendar expand, fonts/icons loading, rotation.
    const mutations = new MutationObserver(later);
    mutations.observe(el, { childList: true, subtree: true, characterData: true });
    window.addEventListener("resize", later);
    tablet.addEventListener("change", later);
    void document.fonts?.ready.then(later);
    return () => {
      clearTimeout(timer);
      mutations.disconnect();
      window.removeEventListener("resize", later);
      tablet.removeEventListener("change", later);
    };
  }, [frame, pathname]);
}

/** The one-screen frame around every tab, with the fit applied. */
export function FitFrame({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useFitScreen(ref);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

/** What this screen reports, for checking the wall tablet (shown on Enheter). */
export function ScreenInfo() {
  const [info, setInfo] = useState<string | null>(null);
  useEffect(() => {
    const read = () => {
      const root = document.documentElement;
      const fit = Number(root.style.getPropertyValue("--fit") || 1);
      setInfo(
        `${window.innerWidth} × ${window.innerHeight} px · pikseltetthet ${window.devicePixelRatio} · ` +
          `skrift ${getComputedStyle(root).fontSize} · tilpasset ${Math.round(fit * 100)} %`,
      );
    };
    read();
    const id = setInterval(read, 2000);
    return () => clearInterval(id);
  }, []);
  return <span className="tabular-nums">{info ?? "…"}</span>;
}
