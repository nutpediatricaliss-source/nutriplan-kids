const fractions = [
  { value: 1 / 4, symbol: "¼" },
  { value: 1 / 3, symbol: "⅓" },
  { value: 1 / 2, symbol: "½" },
  { value: 2 / 3, symbol: "⅔" },
  { value: 3 / 4, symbol: "¾" },
];

/** Presentation only: mirror the editor's multiplier fallback without changing macros. */
function multiplier(value: string | null | undefined): number {
  if (!value?.trim()) return 1;
  const text = value.trim();
  if (text.includes("/")) {
    const parts = text.split("/").map(Number);
    if (parts.length === 2 && parts[0] && parts[1]) return parts[0] / parts[1];
  }
  const number = parseFloat(text);
  return Number.isFinite(number) ? number : 1;
}

export function formatPdfAmount(value: number): string {
  const rounded = Math.round(value * 1000) / 1000;
  const whole = Math.floor(rounded);
  const fraction = fractions.find(({ value }) => Math.abs(rounded - whole - value) < 0.001);
  if (fraction) return `${whole ? `${whole} ` : ""}${fraction.symbol}`;
  return String(rounded);
}

/** Base portions may be decimal, ordinary fractions, or mixed/vulgar fractions. */
export function pdfQuantity(base: string | null | undefined, portions: string | null | undefined): string {
  if (!base?.trim()) return portions?.trim() ?? "";
  const match = base.trim().match(/^(?:(\d+)\s+)?(\d+\s*\/\s*\d+|\d+(?:[.,]\d+)?|[¼⅓½⅔¾])(.*)$/);
  if (!match) return portions?.trim() ?? "";
  const [, whole, amount, rest] = match;
  const vulgar = fractions.find(({ symbol }) => symbol === amount);
  let number = vulgar?.value ?? Number(amount.replace(",", "."));
  if (amount.includes("/")) {
    const [numerator, denominator] = amount.split("/").map(Number);
    number = denominator ? numerator / denominator : NaN;
  }
  // Also accept a mixed fraction without a space, e.g. 1½ taza.
  let unit = rest.trim();
  const trailingFraction = fractions.find(({ symbol }) => unit.startsWith(symbol));
  if (trailingFraction) {
    number += trailingFraction.value;
    unit = unit.slice(trailingFraction.symbol.length).trim();
  }
  number += Number(whole ?? 0);
  if (!Number.isFinite(number)) return portions?.trim() ?? "";
  unit = unit.replace(/\b(?:gramos?|grs?)\b\.?/gi, "g");
  return `${formatPdfAmount(number * multiplier(portions))}${unit ? ` ${unit}` : ""}`;
}