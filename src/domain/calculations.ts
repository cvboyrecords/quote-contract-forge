import { CURRENCIES, roundMoney } from "./currencies.ts";
import type { CurrencyCode, PricingInput, PricingSummary } from "./types.ts";

export function calculatePricing(
  input: PricingInput,
  currency: CurrencyCode = "EUR"
): PricingSummary {
  const decimals = CURRENCIES[currency].decimals;

  const rawSubtotal = input.items.reduce((sum, item) => {
    const qty = Number.isFinite(item.quantity) && item.quantity > 0 ? item.quantity : 0;
    const price = Number.isFinite(item.unitPrice) && item.unitPrice >= 0 ? item.unitPrice : 0;
    return sum + qty * price;
  }, 0);

  const subtotal = roundMoney(rawSubtotal, decimals);

  let rawDiscount = 0;
  const discountValue =
    Number.isFinite(input.discount.value) && input.discount.value > 0
      ? input.discount.value
      : 0;

  if (input.discount.mode === "percentage") {
    const clampedPct = Math.min(100, discountValue);
    rawDiscount = (subtotal * clampedPct) / 100;
  } else if (input.discount.mode === "fixed") {
    rawDiscount = Math.min(subtotal, discountValue);
  }

  const discountAmount = roundMoney(rawDiscount, decimals);
  const taxableAmount = roundMoney(Math.max(0, subtotal - discountAmount), decimals);

  const safeTaxRate =
    Number.isFinite(input.taxRatePercent) && input.taxRatePercent > 0
      ? input.taxRatePercent
      : 0;

  const taxAmount = roundMoney((taxableAmount * safeTaxRate) / 100, decimals);
  const total = roundMoney(taxableAmount + taxAmount, decimals);

  return {
    subtotal,
    discountAmount,
    taxableAmount,
    taxAmount,
    total,
  };
}
