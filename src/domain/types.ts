export type LocaleCode = "pt" | "en" | "fr" | "kea" | "es" | "ar" | "zh";

export type CurrencyCode = "EUR" | "USD" | "CVE";

export type DocumentKind = "quote" | "contract";

export type DiscountMode = "none" | "percentage" | "fixed";

export interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface DiscountConfig {
  mode: DiscountMode;
  value: number;
}

export interface PricingInput {
  items: LineItem[];
  discount: DiscountConfig;
  taxRatePercent: number;
}

export interface PricingSummary {
  subtotal: number;
  discountAmount: number;
  taxableAmount: number;
  taxAmount: number;
  total: number;
}
