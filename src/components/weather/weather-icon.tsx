import { meteoconFor } from "@/lib/met/icon-map";
import { SYMBOL_NAMES_NB } from "@/lib/met/symbol-names";
import { METEOCONS } from "./meteocons.generated";

/**
 * Weather symbol as an inline line icon (Meteocons, MIT). Inlined so its colours
 * (--wx-* variables) follow the palette and the light/dark theme.
 * The SVG strings are generated at build time from a vetted icon set, never from user input.
 */
/** `size` is in px at the 16px base; rendered in rem so it follows the fluid scale. */
export function WeatherIcon({ symbol, size }: { symbol: string | null; size: number }) {
  const svg = symbol ? METEOCONS[meteoconFor(symbol)] : undefined;
  if (!symbol || !svg)
    return (
      <span
        style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }}
        className="inline-block shrink-0"
      />
    );
  const base = symbol.replace(/_(day|night|polartwilight)$/, "");
  return (
    <span
      role="img"
      aria-label={SYMBOL_NAMES_NB[base] ?? symbol}
      style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }}
      className="inline-block shrink-0 [&>svg]:size-full"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
