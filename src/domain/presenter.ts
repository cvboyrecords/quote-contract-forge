import { DICTIONARIES, type Dictionary } from "../i18n/dictionaries.ts";
import { getDirection, LOCALES, type TextDirection } from "../i18n/locales.ts";
import { formatMoney } from "./currencies.ts";
import { buildDocumentSnapshot, type ForgeDocumentInput, type ForgeDocumentOutput } from "./document.ts";
import type { LocaleCode } from "./types.ts";

export interface DocumentLineSummary {
  id: string;
  description: string;
  quantity: number;
  unitPriceFormatted: string;
  lineTotalFormatted: string;
}

export interface DocumentViewModel {
  locale: LocaleCode;
  localeName: string;
  direction: TextDirection;
  dictionary: Dictionary;
  snapshot: ForgeDocumentOutput;
  lines: DocumentLineSummary[];
}

export function buildDocumentView(input: ForgeDocumentInput): DocumentViewModel {
  const dictionary = DICTIONARIES[input.locale] ?? DICTIONARIES.pt;
  const direction = getDirection(input.locale);
  const localeMeta = LOCALES[input.locale] ?? LOCALES.pt;
  const snapshot = buildDocumentSnapshot(input);

  const lines: DocumentLineSummary[] = input.items.map((item, idx) => {
    const qty = Number.isFinite(item.quantity) && item.quantity > 0 ? item.quantity : 0;
    const price = Number.isFinite(item.unitPrice) && item.unitPrice >= 0 ? item.unitPrice : 0;
    const lineTotal = qty * price;

    return {
      id: item.id || String(idx + 1),
      description: item.description,
      quantity: qty,
      unitPriceFormatted: formatMoney(price, input.currency),
      lineTotalFormatted: formatMoney(lineTotal, input.currency),
    };
  });

  return {
    locale: input.locale,
    localeName: localeMeta.nativeName,
    direction,
    dictionary,
    snapshot,
    lines,
  };
}
