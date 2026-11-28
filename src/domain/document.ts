import { calculatePricing } from "./calculations.ts";
import { CURRENCIES, formatMoney } from "./currencies.ts";
import { buildMilestoneSchedule, type MilestoneSlice } from "./extensions.ts";
import type {
  CurrencyCode,
  DiscountConfig,
  DocumentKind,
  LineItem,
  LocaleCode,
  PricingSummary,
} from "./types.ts";

export interface PartyInfo {
  name: string;
  taxId: string;
  address: string;
  contact: string;
}

export interface DocumentMeta {
  number: string;
  issueDate: string;
  validUntil: string;
}

export interface ContractDetails {
  serviceScope: string;
  deliverables: string;
  paymentTerms: string;
  clauses: string;
}

export interface ForgeDocumentInput {
  locale: LocaleCode;
  currency: CurrencyCode;
  kind: DocumentKind;
  provider: PartyInfo;
  client: PartyInfo;
  meta: DocumentMeta;
  items: LineItem[];
  discount: DiscountConfig;
  taxRatePercent: number;
  notes: string;
  contract: ContractDetails;
  milestonePercentages?: number[];
}

export interface ForgeDocumentOutput {
  pricing: PricingSummary;
  formatted: {
    subtotal: string;
    discountAmount: string;
    taxableAmount: string;
    taxAmount: string;
    total: string;
  };
  currencySymbol: string;
  milestones: MilestoneSlice[];
}

export function buildDocumentSnapshot(input: ForgeDocumentInput): ForgeDocumentOutput {
  const pricing = calculatePricing(
    {
      items: input.items,
      discount: input.discount,
      taxRatePercent: input.taxRatePercent,
    },
    input.currency
  );

  const milestones = buildMilestoneSchedule(
    pricing.total,
    input.currency,
    input.milestonePercentages ?? [30, 40, 30]
  );

  return {
    pricing,
    formatted: {
      subtotal: formatMoney(pricing.subtotal, input.currency),
      discountAmount: formatMoney(pricing.discountAmount, input.currency),
      taxableAmount: formatMoney(pricing.taxableAmount, input.currency),
      taxAmount: formatMoney(pricing.taxAmount, input.currency),
      total: formatMoney(pricing.total, input.currency),
    },
    currencySymbol: CURRENCIES[input.currency].symbol,
    milestones,
  };
}
