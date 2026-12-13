// Fixed locale so server and browser render identical text.
export function fmtNum(value: number, digits = 1): string {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function fmtSigned(value: number, digits = 1): string {
  const rounded = Number(value.toFixed(digits));
  if (rounded === 0) return fmtNum(0, digits);
  return `${rounded > 0 ? "+" : "−"}${fmtNum(Math.abs(rounded), digits)}`;
}

export const fmtKg = (kg: number) => `${fmtNum(kg, 0)} kg CO₂e`;
export const fmtTonnes = (kg: number) => `${fmtNum(kg / 1000, 2)} t CO₂e`;
