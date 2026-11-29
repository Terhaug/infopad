const oneDecimal = new Intl.NumberFormat("nb-NO", { maximumFractionDigits: 1 });

/** "3°" / "-2°" (rounded). */
export function formatTemp(value: number | null): string {
  if (value === null) return "–";
  const rounded = Math.round(value);
  return `${Object.is(rounded, -0) ? 0 : rounded}°`;
}

/** "0,4 mm" */
export function formatMm(value: number | null): string {
  if (value === null) return "–";
  return `${oneDecimal.format(value)} mm`;
}

/** "3 m/s" */
export function formatWind(value: number | null): string {
  if (value === null) return "–";
  return `${Math.round(value)} m/s`;
}

const nok = new Intl.NumberFormat("nb-NO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** "2,13" (NOK, two decimals). */
export function formatNok(value: number): string {
  return nok.format(value);
}
