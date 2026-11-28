import { formatMoney } from "./currencies.ts";
import type { ForgeDocumentInput } from "./document.ts";
import { evaluateScopeChange } from "./extensions.ts";

export interface ScopeAddendumRequest {
  title: string;
  description: string;
  extraHours: number;
  hourlyRate: number;
  extraDays: number;
}

export interface ScopeAddendumSummary {
  title: string;
  description: string;
  additionalAmountFormatted: string;
  extraDays: number;
  requiresApproval: boolean;
}

export function convertQuoteToContract(
  quoteInput: ForgeDocumentInput,
  contractNumber: string,
  defaultClauses: string
): ForgeDocumentInput {
  return {
    ...quoteInput,
    kind: "contract",
    meta: {
      ...quoteInput.meta,
      number: contractNumber,
    },
    contract: {
      serviceScope:
        quoteInput.contract.serviceScope ||
        quoteInput.items.map((item) => item.description).filter(Boolean).join("; "),
      deliverables: quoteInput.contract.deliverables || quoteInput.notes,
      paymentTerms: quoteInput.contract.paymentTerms,
      clauses: quoteInput.contract.clauses || defaultClauses,
    },
  };
}

export function formatScopeAddendum(
  request: ScopeAddendumRequest,
  currency: ForgeDocumentInput["currency"]
): ScopeAddendumSummary {
  const impact = evaluateScopeChange(
    request.extraHours,
    request.hourlyRate,
    request.extraDays,
    currency
  );

  return {
    title: request.title,
    description: request.description,
    additionalAmountFormatted: formatMoney(impact.additionalAmount, currency),
    extraDays: impact.extraDays,
    requiresApproval: impact.requiresApproval,
  };
}
