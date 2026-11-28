import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { calculatePricing } from "../domain/calculations";
import { formatMoney } from "../domain/currencies";
import { buildDocumentSnapshot } from "../domain/document";
import { buildMilestoneSchedule, evaluateScopeChange } from "../domain/extensions";
import { buildDocumentView } from "../domain/presenter";
import { renderDocumentText } from "../domain/renderer";
import { convertQuoteToContract, formatScopeAddendum } from "../domain/workflow";
import {
  applyRateCardToDocument,
  buildWebhookPayload,
  computeValidUntilDate,
  RATE_CARD_PACKAGES,
} from "../domain/commercial";
import { getDirection } from "../i18n/locales";

describe("DealForge domain calculations, extensions, presenter, renderer, workflow, commercial, and locales", () => {
  it("calculates percentage discount and VAT in EUR", () => {
    const summary = calculatePricing(
      {
        items: [
          { id: "1", description: "Service A", quantity: 2, unitPrice: 500 },
          { id: "2", description: "Service B", quantity: 1, unitPrice: 200 },
        ],
        discount: { mode: "percentage", value: 10 },
        taxRatePercent: 23,
      },
      "EUR"
    );

    assert.equal(summary.subtotal, 1200);
    assert.equal(summary.discountAmount, 120);
    assert.equal(summary.taxableAmount, 1080);
    assert.equal(summary.taxAmount, 248.4);
    assert.equal(summary.total, 1328.4);
    assert.equal(formatMoney(summary.total, "EUR"), "1328.40 €");
  });

  it("calculates fixed discount and rounds CVE with 0 decimals", () => {
    const summary = calculatePricing(
      {
        items: [{ id: "1", description: "Service package", quantity: 1, unitPrice: 25499 }],
        discount: { mode: "fixed", value: 1500 },
        taxRatePercent: 15,
      },
      "CVE"
    );

    assert.equal(summary.subtotal, 25499);
    assert.equal(summary.discountAmount, 1500);
    assert.equal(summary.taxableAmount, 23999);
    assert.equal(summary.taxAmount, 3600);
    assert.equal(summary.total, 27599);
    assert.equal(formatMoney(summary.total, "CVE"), "27599 CVE");
  });

  it("clamps excessive discount so total never goes negative", () => {
    const summary = calculatePricing(
      {
        items: [{ id: "1", description: "Service", quantity: 1, unitPrice: 100 }],
        discount: { mode: "fixed", value: 999 },
        taxRatePercent: 0,
      },
      "USD"
    );

    assert.equal(summary.discountAmount, 100);
    assert.equal(summary.taxableAmount, 0);
    assert.equal(summary.total, 0);
    assert.equal(formatMoney(summary.total, "USD"), "$0.00");
  });

  it("builds milestone schedule and evaluates scope change impact", () => {
    const schedule = buildMilestoneSchedule(1000, "EUR", [30, 40, 30]);
    assert.equal(schedule.length, 3);
    assert.equal(schedule[0].amount, 300);
    assert.equal(schedule[1].amount, 400);
    assert.equal(schedule[2].amount, 300);

    const change = evaluateScopeChange(4, 50, 2, "EUR");
    assert.equal(change.additionalAmount, 200);
    assert.equal(change.extraDays, 2);
    assert.equal(change.requiresApproval, true);
  });

  it("builds document snapshot and RTL view model for Arabic", () => {
    const docInput = {
      locale: "ar" as const,
      currency: "USD" as const,
      kind: "quote" as const,
      provider: {
        name: "Provider Studio",
        taxId: "TX-01",
        address: "City A",
        contact: "cvboypro@gmail.com",
      },
      client: {
        name: "Client Entity",
        taxId: "CL-02",
        address: "City B",
        contact: "client@example.com",
      },
      meta: {
        number: "DF-2026-001",
        issueDate: "2026-11-28",
        validUntil: "2026-12-15",
      },
      items: [{ id: "1", description: "Implementation", quantity: 1, unitPrice: 500 }],
      discount: { mode: "none" as const, value: 0 },
      taxRatePercent: 0,
      notes: "Net 15",
      contract: {
        serviceScope: "Service scope",
        deliverables: "Deliverables",
        paymentTerms: "30/40/30",
        clauses: "Standard terms",
      },
    };

    const snap = buildDocumentSnapshot(docInput);
    assert.equal(snap.formatted.total, "$500.00");
    assert.equal(snap.milestones[0].amount, 150);

    const view = buildDocumentView(docInput);
    assert.equal(view.direction, "rtl");
    assert.equal(view.lines[0].lineTotalFormatted, "$500.00");
  });

  it("renders contract text with clauses and signatures in Portuguese", () => {
    const rendered = renderDocumentText({
      locale: "pt",
      currency: "EUR",
      kind: "contract",
      provider: {
        name: "Prestador Exemplo",
        taxId: "TAX-999",
        address: "Endereco A",
        contact: "cvboypro@gmail.com",
      },
      client: {
        name: "Cliente Exemplo",
        taxId: "TAX-111",
        address: "Endereco B",
        contact: "cliente@example.com",
      },
      meta: {
        number: "CT-2026-01",
        issueDate: "2026-11-28",
        validUntil: "2026-12-31",
      },
      items: [{ id: "1", description: "Servico principal", quantity: 1, unitPrice: 1000 }],
      discount: { mode: "none", value: 0 },
      taxRatePercent: 23,
      notes: "Pagamento em 3 fases",
      contract: {
        serviceScope: "Escopo definido em proposta",
        deliverables: "Entregaveis acordados",
        paymentTerms: "30 / 40 / 30",
        clauses: "Confidencialidade e rescisao mediante aviso previo",
      },
    });

    assert.equal(rendered.direction, "ltr");
    assert.ok(rendered.plainText.includes("Contrato de Prestacao de Servicos"));
    assert.ok(rendered.plainText.includes("Assinatura do Prestador"));
  });

  it("converts quote to contract and formats scope addendum", () => {
    const quote = {
      locale: "pt" as const,
      currency: "EUR" as const,
      kind: "quote" as const,
      provider: {
        name: "Prestador Exemplo",
        taxId: "TAX-999",
        address: "Endereco A",
        contact: "cvboypro@gmail.com",
      },
      client: {
        name: "Cliente Exemplo",
        taxId: "TAX-111",
        address: "Endereco B",
        contact: "cliente@example.com",
      },
      meta: {
        number: "QT-2026-01",
        issueDate: "2026-11-28",
        validUntil: "2026-12-15",
      },
      items: [{ id: "1", description: "Landing page", quantity: 1, unitPrice: 800 }],
      discount: { mode: "none" as const, value: 0 },
      taxRatePercent: 0,
      notes: "Entrega em 10 dias",
      contract: {
        serviceScope: "",
        deliverables: "",
        paymentTerms: "50 / 50",
        clauses: "",
      },
    };

    const contract = convertQuoteToContract(quote, "CT-2026-09", "Clausulas padrao");
    assert.equal(contract.kind, "contract");
    assert.equal(contract.meta.number, "CT-2026-09");
    assert.equal(contract.contract.serviceScope, "Landing page");
    assert.equal(contract.contract.clauses, "Clausulas padrao");

    const addendum = formatScopeAddendum(
      {
        title: "Extra section",
        description: "New pricing table",
        extraHours: 3,
        hourlyRate: 40,
        extraDays: 1,
      },
      "EUR"
    );
    assert.equal(addendum.additionalAmountFormatted, "120.00 €");
    assert.equal(addendum.extraDays, 1);
    assert.equal(addendum.requiresApproval, true);
  });

  it("applies rate card package, computes validity date, and builds webhook payload", () => {
    assert.equal(computeValidUntilDate("2026-11-28", 14), "2026-12-12");

    const baseDoc = {
      locale: "pt" as const,
      currency: "EUR" as const,
      kind: "quote" as const,
      provider: {
        name: "Studio",
        taxId: "TX-1",
        address: "Addr 1",
        contact: "cvboypro@gmail.com",
      },
      client: {
        name: "Enterprise Client",
        taxId: "CL-1",
        address: "Addr 2",
        contact: "ops@client.example",
      },
      meta: {
        number: "DF-100",
        issueDate: "2026-11-28",
        validUntil: "2026-11-28",
      },
      items: [{ id: "1", description: "Initial", quantity: 1, unitPrice: 100 }],
      discount: { mode: "none" as const, value: 0 },
      taxRatePercent: 0,
      notes: "",
      contract: {
        serviceScope: "",
        deliverables: "",
        paymentTerms: "30 / 40 / 30",
        clauses: "",
      },
    };

    const pkg = RATE_CARD_PACKAGES[0];
    const updated = applyRateCardToDocument(baseDoc, pkg, 1500);
    assert.equal(updated.items[0].unitPrice, 1500);
    assert.equal(updated.meta.validUntil, "2026-12-12");
    assert.ok(updated.contract.serviceScope.length > 0);

    const payload = buildWebhookPayload(updated, "approved");
    assert.equal(payload.status, "approved");
    assert.equal(payload.totals.total, 1500);
  });

  it("returns RTL only for Arabic and LTR for all other 6 locales", () => {
    assert.equal(getDirection("ar"), "rtl");
    assert.equal(getDirection("pt"), "ltr");
    assert.equal(getDirection("en"), "ltr");
    assert.equal(getDirection("fr"), "ltr");
    assert.equal(getDirection("kea"), "ltr");
    assert.equal(getDirection("es"), "ltr");
    assert.equal(getDirection("zh"), "ltr");
  });
});
