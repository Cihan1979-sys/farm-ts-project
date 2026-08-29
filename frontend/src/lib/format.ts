export function formatPrice(value: number, currency: string, lang: string): string {
  const digits = value < 5 ? 4 : 2;
  try {
    return new Intl.NumberFormat(lang === "de" ? "de-DE" : "en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(value);
  } catch {
    return `${value.toFixed(digits)} ${currency}`;
  }
}

export function formatPercent(value: number | null): string {
  if (value === null || Number.isNaN(value)) return "–";
  return `${value > 0 ? "+" : ""}${value.toFixed(2)} %`;
}

export function formatNumber(value: number | null, digits = 2): string {
  if (value === null || Number.isNaN(value)) return "–";
  return value.toFixed(digits);
}

export function changeClass(value: number | null): string {
  if (value === null || value === 0) return "text-muted-foreground";
  return value > 0 ? "text-emerald-500" : "text-rose-500";
}
