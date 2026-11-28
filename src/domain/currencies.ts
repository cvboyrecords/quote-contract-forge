import type { CurrencyCode } from "./types.ts";

export interface CurrencyMeta {
  code: CurrencyCode;
  symbol: string;
  label: string;
  decimals: number;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyMeta> = {
  EUR: { code: "EUR", symbol: "€", label: "EUR (€)", decimals: 2 },
  USD: { code: "USD", symbol: "$", label: "USD ($)", decimals: 2 },
  CVE: { code: "CVE", symbol: "CVE", label: "CVE", decimals: 0 },
};

export function roundMoney(amount: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round((amount + Number.EPSILON) * factor) / factor;
}

export function formatMoney(amount: number, currency: CurrencyCode): string {
  const meta = CURRENCIES[currency];
  const rounded = roundMoney(amount, meta.decimals);
  const formattedNumber = rounded.toFixed(meta.decimals);

  if (currency === "EUR") {
    return `${formattedNumber} ${meta.symbol}`;
  }
  if (currency === "CVE") {
    return `${formattedNumber} ${meta.symbol}`;
  }
  return `${meta.symbol}${formattedNumber}`;
}
