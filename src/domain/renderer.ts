import { buildDocumentView, type DocumentViewModel } from "./presenter.ts";
import type { ForgeDocumentInput } from "./document.ts";

export interface RenderedDocument {
  title: string;
  direction: DocumentViewModel["direction"];
  locale: DocumentViewModel["locale"];
  plainText: string;
}

export function renderDocumentText(input: ForgeDocumentInput): RenderedDocument {
  const view = buildDocumentView(input);
  const { dictionary: d, snapshot, lines, direction, locale } = view;

  const title = input.kind === "quote" ? d.quoteOption : d.contractOption;

  const headerLines = [
    `${d.appTitle} — ${title}`,
    `${d.documentNumberLabel}: ${input.meta.number} | ${d.issueDateLabel}: ${input.meta.issueDate} | ${d.validUntilLabel}: ${input.meta.validUntil}`,
    `${d.currencyLabel}: ${input.currency} | ${d.languageLabel}: ${view.localeName}`,
    "",
    `${d.providerSection}: ${input.provider.name} (${input.provider.taxId})`,
    `${d.addressLabel}: ${input.provider.address} | ${d.contactLabel}: ${input.provider.contact}`,
    "",
    `${d.clientSection}: ${input.client.name} (${input.client.taxId})`,
    `${d.addressLabel}: ${input.client.address} | ${d.contactLabel}: ${input.client.contact}`,
    "",
    `--- ${d.itemsSection} ---`,
  ];

  const itemLines = lines.map(
    (line, idx) =>
      `${idx + 1}. ${line.description} | ${d.quantityLabel}: ${line.quantity} x ${line.unitPriceFormatted} = ${line.lineTotalFormatted}`
  );

  const summaryLines = [
    "",
    `${d.subtotalLabel}: ${snapshot.formatted.subtotal}`,
    `${d.discountAmountLabel}: ${snapshot.formatted.discountAmount}`,
    `${d.taxAmountLabel} (${input.taxRatePercent}%): ${snapshot.formatted.taxAmount}`,
    `${d.totalLabel}: ${snapshot.formatted.total}`,
  ];

  const milestoneLines =
    snapshot.milestones.length > 0
      ? [
          "",
          `--- ${d.paymentTermsLabel} ---`,
          ...snapshot.milestones.map(
            (m) => `${m.label} (${m.percentage}%): ${m.amount} ${snapshot.currencySymbol}`
          ),
        ]
      : [];

  const contractLines =
    input.kind === "contract"
      ? [
          "",
          `--- ${d.contractSection} ---`,
          `${d.serviceScopeLabel}: ${input.contract.serviceScope}`,
          `${d.deliverablesLabel}: ${input.contract.deliverables}`,
          `${d.paymentTermsLabel}: ${input.contract.paymentTerms}`,
          `${d.clausesLabel}: ${input.contract.clauses}`,
        ]
      : [];

  const notesAndSignatures = [
    input.notes ? `\n${d.notesLabel}: ${input.notes}` : "",
    "",
    `_________________________          _________________________`,
    `${d.providerSignature}               ${d.clientSignature}`,
    `${d.dateSignature}: ____/____/______             ${d.dateSignature}: ____/____/______`,
  ].filter(Boolean);

  const plainText = [
    ...headerLines,
    ...itemLines,
    ...summaryLines,
    ...milestoneLines,
    ...contractLines,
    ...notesAndSignatures,
  ].join("\n");

  return {
    title,
    direction,
    locale,
    plainText,
  };
}
