import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { calculatePricing } from "../domain/calculations.ts";
import { formatMoney } from "../domain/currencies.ts";
import { buildDocumentSnapshot } from "../domain/document.ts";
import { buildMilestoneSchedule, evaluateScopeChange } from "../domain/extensions.ts";
import { buildDocumentView } from "../domain/presenter.ts";
import { getDirection } from "../i18n/locales.ts";

describe("DealForge domain calculations, extensions, presenter, and locales", () => {
  it("calculates percentage discount and VAT in EUR", () => {
    const summary = calculatePricing(
      {
        items: [
          { id: "1", description: "Web build", quantity: 2, unitPrice: 500 },
          { id: "2", description: "Setup", quantity: 1, unitPrice: 200 },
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
        items: [{ id: "1", description: "Producao musical", quantity: 1, unitPrice: 25499 }],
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
        name: "CV Boy Records Productions",
        taxId: "TX-01",
        address: "Praia / Chartres",
        contact: "info@cvboyrecords.com",
      },
      client: {
        name: "Client Corp",
        taxId: "CL-02",
        address: "Dubai",
        contact: "client@example.com",
      },
      meta: {
        number: "DF-2026-001",
        issueDate: "2026-11-28",
        validUntil: "2026-12-15",
      },
      items: [{ id: "1", description: "Automation Setup", quantity: 1, unitPrice: 500 }],
      discount: { mode: "none" as const, value: 0 },
      taxRatePercent: 0,
      notes: "Net 15",
      contract: {
        serviceScope: "Workflow setup",
        deliverables: "n8n + docs",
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
