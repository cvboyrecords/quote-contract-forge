import { CURRENCIES, roundMoney } from "./currencies.ts";
import type { CurrencyCode } from "./types.ts";

export type ExtensionModuleId =
  | "scope-shield"
  | "handover-kit"
  | "retainer-pulse"
  | "milestone-pay"
  | "rate-card-studio"
  | "client-onboarding";

export interface MilestoneSlice {
  label: string;
  percentage: number;
  amount: number;
}

export interface ScopeChangeImpact {
  additionalAmount: number;
  extraDays: number;
  requiresApproval: boolean;
}

export function buildMilestoneSchedule(
  totalAmount: number,
  currency: CurrencyCode,
  percentages: number[] = [30, 40, 30]
): MilestoneSlice[] {
  const decimals = CURRENCIES[currency].decimals;
  const safeTotal = Number.isFinite(totalAmount) && totalAmount > 0 ? totalAmount : 0;
  const validPercents = percentages.length > 0 ? percentages : [100];

  let allocated = 0;
  return validPercents.map((pct, index) => {
    const cleanPct = Number.isFinite(pct) && pct > 0 ? pct : 0;
    const isLast = index === validPercents.length - 1;
    const amount = isLast
      ? roundMoney(Math.max(0, safeTotal - allocated), decimals)
      : roundMoney((safeTotal * cleanPct) / 100, decimals);

    allocated = roundMoney(allocated + amount, decimals);

    return {
      label: `Milestone ${index + 1}`,
      percentage: cleanPct,
      amount,
    };
  });
}

export function evaluateScopeChange(
  extraHours: number,
  hourlyRate: number,
  extraDays: number,
  currency: CurrencyCode = "EUR"
): ScopeChangeImpact {
  const decimals = CURRENCIES[currency].decimals;
  const hours = Number.isFinite(extraHours) && extraHours > 0 ? extraHours : 0;
  const rate = Number.isFinite(hourlyRate) && hourlyRate >= 0 ? hourlyRate : 0;
  const days = Number.isFinite(extraDays) && extraDays > 0 ? Math.ceil(extraDays) : 0;
  const additionalAmount = roundMoney(hours * rate, decimals);

  return {
    additionalAmount,
    extraDays: days,
    requiresApproval: additionalAmount > 0 || days > 0,
  };
}
