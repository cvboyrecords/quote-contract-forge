"use client";

import React, { useEffect, useMemo, useState } from "react";
import type {
  CurrencyCode,
  DiscountMode,
  DocumentKind,
  LineItem,
  LocaleCode,
} from "../domain/types";
import type { ForgeDocumentInput } from "../domain/document";
import { formatMoney } from "../domain/currencies";
import { LOCALE_LIST } from "../i18n/locales";
import { buildDocumentView } from "../domain/presenter";
import { renderDocumentText } from "../domain/renderer";
import { convertQuoteToContract, formatScopeAddendum } from "../domain/workflow";
import {
  applyRateCardToDocument,
  buildWebhookPayload,
  computeValidUntilDate,
  RATE_CARD_PACKAGES,
  type DealStatus,
} from "../domain/commercial";

const STORAGE_KEY = "dealforge_draft_v1";
const ARCHIVE_KEY = "dealforge_archive_v1";

interface SavedRecord {
  id: string;
  number: string;
  kind: DocumentKind;
  status: DealStatus;
  updatedAt: string;
  data: ForgeDocumentInput;
  acceptedBy: string;
  acceptanceRef: string;
}

const INITIAL_ITEMS: LineItem[] = [
  { id: "item-1", description: "", quantity: 1, unitPrice: 0 },
];

const MILESTONE_PRESETS: { id: string; label: string; percentages: number[] }[] = [
  { id: "30-40-30", label: "30 / 40 / 30", percentages: [30, 40, 30] },
  { id: "50-50", label: "50 / 50", percentages: [50, 50] },
  { id: "100", label: "100%", percentages: [100] },
];

export function DealForgeWorkspace() {
  const [locale, setLocale] = useState<LocaleCode>("pt");
  const [currency, setCurrency] = useState<CurrencyCode>("EUR");
  const [kind, setKind] = useState<DocumentKind>("quote");
  const [dealStatus, setDealStatus] = useState<DealStatus>("draft");

  const [providerName, setProviderName] = useState("");
  const [providerTaxId, setProviderTaxId] = useState("");
  const [providerAddress, setProviderAddress] = useState("");
  const [providerContact, setProviderContact] = useState("");

  const [clientName, setClientName] = useState("");
  const [clientTaxId, setClientTaxId] = useState("");
  const [clientAddress, setClientAddress] = useState("");
  const [clientContact, setClientContact] = useState("");

  const [docNumber, setDocNumber] = useState("DF-001");
  const [issueDate, setIssueDate] = useState("2026-11-28");
  const [validDays, setValidDays] = useState<number>(14);
  const [validUntil, setValidUntil] = useState("2026-12-12");

  const [items, setItems] = useState<LineItem[]>(INITIAL_ITEMS);
  const [discountMode, setDiscountMode] = useState<DiscountMode>("none");
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [taxRatePercent, setTaxRatePercent] = useState<number>(0);
  const [notes, setNotes] = useState("");

  const [milestonePresetId, setMilestonePresetId] = useState<string>("30-40-30");

  const [serviceScope, setServiceScope] = useState("");
  const [deliverables, setDeliverables] = useState("");
  const [paymentTerms, setPaymentTerms] = useState("30 / 40 / 30");
  const [clauses, setClauses] = useState("");

  const [acceptedBy, setAcceptedBy] = useState("");
  const [acceptanceRef, setAcceptanceRef] = useState("");

  const [addendumTitle, setAddendumTitle] = useState("");
  const [addendumHours, setAddendumHours] = useState<number>(0);
  const [addendumRate, setAddendumRate] = useState<number>(0);
  const [addendumDays, setAddendumDays] = useState<number>(0);

  const [webhookUrl, setWebhookUrl] = useState("");
  const [webhookFeedback, setWebhookFeedback] = useState("");
  const [copied, setCopied] = useState(false);
  const [copiedShort, setCopiedShort] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);
  const [archive, setArchive] = useState<SavedRecord[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const rawArchive = window.localStorage.getItem(ARCHIVE_KEY);
      if (rawArchive) {
        const parsedArchive = JSON.parse(rawArchive);
        if (Array.isArray(parsedArchive)) setArchive(parsedArchive);
      }
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved.locale) setLocale(saved.locale);
        if (saved.currency) setCurrency(saved.currency);
        if (saved.kind) setKind(saved.kind);
        if (saved.dealStatus) setDealStatus(saved.dealStatus);
        if (typeof saved.providerName === "string") setProviderName(saved.providerName);
        if (typeof saved.providerTaxId === "string") setProviderTaxId(saved.providerTaxId);
        if (typeof saved.providerAddress === "string") setProviderAddress(saved.providerAddress);
        if (typeof saved.providerContact === "string") setProviderContact(saved.providerContact);
        if (typeof saved.clientName === "string") setClientName(saved.clientName);
        if (typeof saved.clientTaxId === "string") setClientTaxId(saved.clientTaxId);
        if (typeof saved.clientAddress === "string") setClientAddress(saved.clientAddress);
        if (typeof saved.clientContact === "string") setClientContact(saved.clientContact);
        if (typeof saved.docNumber === "string") setDocNumber(saved.docNumber);
        if (typeof saved.issueDate === "string") setIssueDate(saved.issueDate);
        if (typeof saved.validDays === "number") setValidDays(saved.validDays);
        if (typeof saved.validUntil === "string") setValidUntil(saved.validUntil);
        if (Array.isArray(saved.items) && saved.items.length > 0) setItems(saved.items);
        if (saved.discountMode) setDiscountMode(saved.discountMode);
        if (typeof saved.discountValue === "number") setDiscountValue(saved.discountValue);
        if (typeof saved.taxRatePercent === "number") setTaxRatePercent(saved.taxRatePercent);
        if (typeof saved.notes === "string") setNotes(saved.notes);
        if (typeof saved.milestonePresetId === "string") setMilestonePresetId(saved.milestonePresetId);
        if (typeof saved.serviceScope === "string") setServiceScope(saved.serviceScope);
        if (typeof saved.deliverables === "string") setDeliverables(saved.deliverables);
        if (typeof saved.paymentTerms === "string") setPaymentTerms(saved.paymentTerms);
        if (typeof saved.clauses === "string") setClauses(saved.clauses);
        if (typeof saved.acceptedBy === "string") setAcceptedBy(saved.acceptedBy);
        if (typeof saved.acceptanceRef === "string") setAcceptanceRef(saved.acceptanceRef);
        if (typeof saved.addendumTitle === "string") setAddendumTitle(saved.addendumTitle);
        if (typeof saved.addendumHours === "number") setAddendumHours(saved.addendumHours);
        if (typeof saved.addendumRate === "number") setAddendumRate(saved.addendumRate);
        if (typeof saved.addendumDays === "number") setAddendumDays(saved.addendumDays);
        if (typeof saved.webhookUrl === "string") setWebhookUrl(saved.webhookUrl);
      }
    } catch {
      // Ignora erro de armazenamento privado
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          locale,
          currency,
          kind,
          dealStatus,
          providerName,
          providerTaxId,
          providerAddress,
          providerContact,
          clientName,
          clientTaxId,
          clientAddress,
          clientContact,
          docNumber,
          issueDate,
          validDays,
          validUntil,
          items,
          discountMode,
          discountValue,
          taxRatePercent,
          notes,
          milestonePresetId,
          serviceScope,
          deliverables,
          paymentTerms,
          clauses,
          acceptedBy,
          acceptanceRef,
          addendumTitle,
          addendumHours,
          addendumRate,
          addendumDays,
          webhookUrl,
        })
      );
    } catch {
      // Ignora quota excedida
    }
  }, [
    hydrated,
    locale,
    currency,
    kind,
    dealStatus,
    providerName,
    providerTaxId,
    providerAddress,
    providerContact,
    clientName,
    clientTaxId,
    clientAddress,
    clientContact,
    docNumber,
    issueDate,
    validDays,
    validUntil,
    items,
    discountMode,
    discountValue,
    taxRatePercent,
    notes,
    milestonePresetId,
    serviceScope,
    deliverables,
    paymentTerms,
    clauses,
    acceptedBy,
    acceptanceRef,
    addendumTitle,
    addendumHours,
    addendumRate,
    addendumDays,
    webhookUrl,
  ]);

  const activeMilestonePercentages = useMemo(() => {
    const found = MILESTONE_PRESETS.find((p) => p.id === milestonePresetId);
    return found ? found.percentages : [30, 40, 30];
  }, [milestonePresetId]);

  const docInput = useMemo<ForgeDocumentInput>(
    () => ({
      locale,
      currency,
      kind,
      provider: {
        name: providerName,
        taxId: providerTaxId,
        address: providerAddress,
        contact: providerContact,
      },
      client: {
        name: clientName,
        taxId: clientTaxId,
        address: clientAddress,
        contact: clientContact,
      },
      meta: {
        number: docNumber,
        issueDate,
        validUntil,
      },
      items,
      discount: {
        mode: discountMode,
        value: discountValue,
      },
      taxRatePercent,
      notes,
      contract: {
        serviceScope,
        deliverables,
        paymentTerms,
        clauses,
      },
      milestonePercentages: activeMilestonePercentages,
    }),
    [
      locale,
      currency,
      kind,
      providerName,
      providerTaxId,
      providerAddress,
      providerContact,
      clientName,
      clientTaxId,
      clientAddress,
      clientContact,
      docNumber,
      issueDate,
      validUntil,
      items,
      discountMode,
      discountValue,
      taxRatePercent,
      notes,
      serviceScope,
      deliverables,
      paymentTerms,
      clauses,
      activeMilestonePercentages,
    ]
  );

  const view = useMemo(() => buildDocumentView(docInput), [docInput]);
  const rendered = useMemo(() => renderDocumentText(docInput), [docInput]);
  const addendum = useMemo(
    () =>
      formatScopeAddendum(
        {
          title: addendumTitle,
          description: addendumTitle,
          extraHours: addendumHours,
          hourlyRate: addendumRate,
          extraDays: addendumDays,
        },
        currency
      ),
    [addendumTitle, addendumHours, addendumRate, addendumDays, currency]
  );

  const payloadJson = useMemo(
    () => JSON.stringify(buildWebhookPayload(docInput, dealStatus), null, 2),
    [docInput, dealStatus]
  );

  const shortMessage = useMemo(() => {
    const statusLabel = dealStatus.toUpperCase();
    const baseLine = `${rendered.title} (${docNumber}) [${statusLabel}] — Total: ${view.snapshot.formatted.total}`;
    const hasAddendum = addendumTitle.trim().length > 0 || addendumHours > 0 || addendumDays > 0;
    if (!hasAddendum) return baseLine;
    return `${baseLine}\nAdenda (${addendumTitle || "Extra"}): +${addendum.additionalAmountFormatted} | +${addendum.extraDays}d`;
  }, [rendered.title, docNumber, dealStatus, view.snapshot.formatted.total, addendumTitle, addendumHours, addendumDays, addendum]);

  const d = view.dictionary;

  function handleAutoValidity(days: number) {
    setValidDays(days);
    setValidUntil(computeValidUntilDate(issueDate, days));
  }

  function handleSelectRateCard(pkgId: string) {
    const pkg = RATE_CARD_PACKAGES.find((p) => p.id === pkgId);
    if (!pkg) return;
    const updated = applyRateCardToDocument(docInput, pkg);
    setItems(updated.items);
    setServiceScope(updated.contract.serviceScope);
    setDeliverables(updated.contract.deliverables);
    setValidDays(pkg.estimatedDays);
    setValidUntil(updated.meta.validUntil);
  }

  function addItemRow() {
    setItems((prev) => [
      ...prev,
      {
        id: `item-${Date.now()}-${prev.length + 1}`,
        description: "",
        quantity: 1,
        unitPrice: 0,
      },
    ]);
  }

  function updateItem(id: string, patch: Partial<LineItem>) {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  }

  function removeItem(id: string) {
    setItems((prev) => (prev.length > 1 ? prev.filter((it) => it.id !== id) : prev));
  }

  function handleConvertToContract() {
    const converted = convertQuoteToContract(
      docInput,
      docNumber.startsWith("CT-") ? docNumber : `CT-${docNumber}`,
      clauses
    );
    setKind(converted.kind);
    setDocNumber(converted.meta.number);
    setServiceScope(converted.contract.serviceScope);
    setDeliverables(converted.contract.deliverables);
    setPaymentTerms(converted.contract.paymentTerms);
    setClauses(converted.contract.clauses);
  }

  function handleSaveToArchive() {
    const cleanNumber = docNumber.trim() || `DOC-${Date.now()}`;
    const entry: SavedRecord = {
      id: `${cleanNumber}-${Date.now()}`,
      number: cleanNumber,
      kind,
      status: dealStatus,
      updatedAt: new Date().toISOString().slice(0, 16).replace("T", " "),
      data: docInput,
      acceptedBy,
      acceptanceRef,
    };
    const nextArchive = [entry, ...archive.filter((r) => r.number !== cleanNumber)].slice(0, 20);
    setArchive(nextArchive);
    try {
      window.localStorage.setItem(ARCHIVE_KEY, JSON.stringify(nextArchive));
    } catch {
      // Ignora erro de armazenamento
    }
  }

  function handleLoadRecord(rec: SavedRecord) {
    setLocale(rec.data.locale);
    setCurrency(rec.data.currency);
    setKind(rec.data.kind);
    setDealStatus(rec.status);
    setProviderName(rec.data.provider.name);
    setProviderTaxId(rec.data.provider.taxId);
    setProviderAddress(rec.data.provider.address);
    setProviderContact(rec.data.provider.contact);
    setClientName(rec.data.client.name);
    setClientTaxId(rec.data.client.taxId);
    setClientAddress(rec.data.client.address);
    setClientContact(rec.data.client.contact);
    setDocNumber(rec.data.meta.number);
    setIssueDate(rec.data.meta.issueDate);
    setValidUntil(rec.data.meta.validUntil);
    setItems(rec.data.items.length > 0 ? rec.data.items : INITIAL_ITEMS);
    setDiscountMode(rec.data.discount.mode);
    setDiscountValue(rec.data.discount.value);
    setTaxRatePercent(rec.data.taxRatePercent);
    setNotes(rec.data.notes);
    setServiceScope(rec.data.contract.serviceScope);
    setDeliverables(rec.data.contract.deliverables);
    setPaymentTerms(rec.data.contract.paymentTerms);
    setClauses(rec.data.contract.clauses);
    setAcceptedBy(rec.acceptedBy);
    setAcceptanceRef(rec.acceptanceRef);
  }

  function handleDeleteRecord(numberToRemove: string) {
    const nextArchive = archive.filter((r) => r.number !== numberToRemove);
    setArchive(nextArchive);
    try {
      window.localStorage.setItem(ARCHIVE_KEY, JSON.stringify(nextArchive));
    } catch {
      // Ignora erro de armazenamento
    }
  }

  async function handleCopyText() {
    try {
      await navigator.clipboard.writeText(rendered.plainText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  async function handleCopyShortMessage() {
    try {
      await navigator.clipboard.writeText(shortMessage);
      setCopiedShort(true);
      window.setTimeout(() => setCopiedShort(false), 2000);
    } catch {
      setCopiedShort(false);
    }
  }

  async function handleCopyJson() {
    try {
      await navigator.clipboard.writeText(payloadJson);
      setCopiedJson(true);
      window.setTimeout(() => setCopiedJson(false), 2000);
    } catch {
      setCopiedJson(false);
    }
  }

  async function handleSendWebhook() {
    const target = webhookUrl.trim();
    if (!target) {
      setWebhookFeedback("Sem URL definido — usa Copiar JSON ou cola um webhook.");
      return;
    }
    try {
      const res = await fetch(target, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payloadJson,
      });
      setWebhookFeedback(res.ok ? `Enviado (${res.status})` : `Falhou (${res.status})`);
    } catch {
      setWebhookFeedback("Erro de rede ou CORS no destino.");
    }
  }

  function handleReset() {
    setDealStatus("draft");
    setProviderName("");
    setProviderTaxId("");
    setProviderAddress("");
    setProviderContact("");
    setClientName("");
    setClientTaxId("");
    setClientAddress("");
    setClientContact("");
    setItems(INITIAL_ITEMS);
    setDiscountMode("none");
    setDiscountValue(0);
    setTaxRatePercent(0);
    setNotes("");
    setMilestonePresetId("30-40-30");
    setServiceScope("");
    setDeliverables("");
    setPaymentTerms("30 / 40 / 30");
    setClauses("");
    setAcceptedBy("");
    setAcceptanceRef("");
    setAddendumTitle("");
    setAddendumHours(0);
    setAddendumRate(0);
    setAddendumDays(0);
    setWebhookFeedback("");
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignora erro de armazenamento
    }
  }

  return (
    <div dir={view.direction} style={{ maxWidth: 1240, margin: "0 auto", padding: 20 }}>
      <header
        className="no-print"
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 12,
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 20,
          padding: 16,
          borderRadius: 12,
          background: "#1e293b",
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: 24 }}>{d.appTitle}</h1>
          <p style={{ margin: "4px 0 0", color: "#94a3b8", fontSize: 14 }}>{d.appSubtitle}</p>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
          <select
            aria-label={d.languageLabel}
            value={locale}
            onChange={(e) => setLocale(e.target.value as LocaleCode)}
            style={{ padding: 8, borderRadius: 8 }}
          >
            {LOCALE_LIST.map((loc) => (
              <option key={loc.code} value={loc.code}>
                {loc.nativeName} ({loc.code})
              </option>
            ))}
          </select>

          <select
            aria-label={d.currencyLabel}
            value={currency}
            onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
            style={{ padding: 8, borderRadius: 8 }}
          >
            <option value="EUR">EUR (€)</option>
            <option value="USD">USD ($)</option>
            <option value="CVE">CVE</option>
          </select>

          <select
            aria-label={d.documentTypeLabel}
            value={kind}
            onChange={(e) => setKind(e.target.value as DocumentKind)}
            style={{ padding: 8, borderRadius: 8 }}
          >
            <option value="quote">{d.quoteOption}</option>
            <option value="contract">{d.contractOption}</option>
          </select>

          <select
            aria-label="Estado comercial"
            value={dealStatus}
            onChange={(e) => setDealStatus(e.target.value as DealStatus)}
            style={{ padding: 8, borderRadius: 8 }}
          >
            <option value="draft">Rascunho</option>
            <option value="sent">Enviado</option>
            <option value="approved">Aprovado</option>
            <option value="invoiced">Faturado</option>
          </select>

          {kind === "quote" && (
            <button
              type="button"
              onClick={handleConvertToContract}
              style={{ padding: "8px 12px", borderRadius: 8, cursor: "pointer" }}
            >
              {d.contractOption}
            </button>
          )}

          <button
            type="button"
            onClick={handleSaveToArchive}
            style={{ padding: "8px 12px", borderRadius: 8, cursor: "pointer" }}
          >
            Guardar Histórico
          </button>

          <button
            type="button"
            onClick={handleCopyText}
            style={{ padding: "8px 12px", borderRadius: 8, cursor: "pointer", fontWeight: 600 }}
          >
            {copied ? "Copiado" : "Copiar Texto"}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            style={{ padding: "8px 12px", borderRadius: 8, cursor: "pointer", fontWeight: 600 }}
          >
            {d.exportPdf}
          </button>

          <button
            type="button"
            onClick={handleReset}
            style={{ padding: "8px 12px", borderRadius: 8, cursor: "pointer" }}
          >
            {d.resetForm}
          </button>
        </div>
      </header>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: 20 }}>
        <section
          className="no-print"
          style={{ background: "#1e293b", padding: 16, borderRadius: 12, display: "grid", gap: 12 }}
        >
          <div style={{ display: "grid", gap: 6 }}>
            <h2 style={{ margin: 0, fontSize: 16 }}>RateCard (Pacotes Prontos)</h2>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {RATE_CARD_PACKAGES.map((pkg) => (
                <button
                  key={pkg.id}
                  type="button"
                  onClick={() => handleSelectRateCard(pkg.id)}
                  style={{ padding: "6px 10px", borderRadius: 6, cursor: "pointer", fontSize: 12 }}
                >
                  {pkg.name} ({formatMoney(pkg.basePrice, currency)} · {pkg.estimatedDays}d)
                </button>
              ))}
            </div>
          </div>

          <h2 style={{ margin: "4px 0 0", fontSize: 18 }}>{d.providerSection}</h2>
          <input placeholder={d.nameLabel} value={providerName} onChange={(e) => setProviderName(e.target.value)} style={{ padding: 8, borderRadius: 6 }} />
          <input placeholder={d.taxIdLabel} value={providerTaxId} onChange={(e) => setProviderTaxId(e.target.value)} style={{ padding: 8, borderRadius: 6 }} />
          <input placeholder={d.addressLabel} value={providerAddress} onChange={(e) => setProviderAddress(e.target.value)} style={{ padding: 8, borderRadius: 6 }} />
          <input placeholder={d.contactLabel} value={providerContact} onChange={(e) => setProviderContact(e.target.value)} style={{ padding: 8, borderRadius: 6 }} />

          <h2 style={{ margin: "4px 0 0", fontSize: 18 }}>{d.clientSection}</h2>
          <input placeholder={d.nameLabel} value={clientName} onChange={(e) => setClientName(e.target.value)} style={{ padding: 8, borderRadius: 6 }} />
          <input placeholder={d.taxIdLabel} value={clientTaxId} onChange={(e) => setClientTaxId(e.target.value)} style={{ padding: 8, borderRadius: 6 }} />
          <input placeholder={d.addressLabel} value={clientAddress} onChange={(e) => setClientAddress(e.target.value)} style={{ padding: 8, borderRadius: 6 }} />
          <input placeholder={d.contactLabel} value={clientContact} onChange={(e) => setClientContact(e.target.value)} style={{ padding: 8, borderRadius: 6 }} />

          <h2 style={{ margin: "4px 0 0", fontSize: 18 }}>{d.documentMetaSection}</h2>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
            <input placeholder={d.documentNumberLabel} value={docNumber} onChange={(e) => setDocNumber(e.target.value)} style={{ padding: 8, borderRadius: 6 }} />
            <input type="date" aria-label={d.issueDateLabel} value={issueDate} onChange={(e) => setIssueDate(e.target.value)} style={{ padding: 8, borderRadius: 6 }} />
            <input type="date" aria-label={d.validUntilLabel} value={validUntil} onChange={(e) => setValidUntil(e.target.value)} style={{ padding: 8, borderRadius: 6 }} />
          </div>

          <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
            <span style={{ fontSize: 12, color: "#cbd5e1" }}>Validade rápida:</span>
            {[7, 14, 30].map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => handleAutoValidity(days)}
                style={{
                  padding: "4px 8px",
                  borderRadius: 6,
                  cursor: "pointer",
                  fontSize: 12,
                  fontWeight: validDays === days ? 700 : 400,
                }}
              >
                +{days}d
              </button>
            ))}
          </div>

          <h2 style={{ margin: "4px 0 0", fontSize: 18 }}>{d.itemsSection}</h2>
          {items.map((item) => (
            <div key={item.id} style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr auto", gap: 6 }}>
              <input
                placeholder={d.descriptionLabel}
                value={item.description}
                onChange={(e) => updateItem(item.id, { description: e.target.value })}
                style={{ padding: 8, borderRadius: 6 }}
              />
              <input
                type="number"
                min={0}
                aria-label={d.quantityLabel}
                value={item.quantity}
                onChange={(e) => updateItem(item.id, { quantity: Number(e.target.value) })}
                style={{ padding: 8, borderRadius: 6 }}
              />
              <input
                type="number"
                min={0}
                step="any"
                aria-label={d.unitPriceLabel}
                value={item.unitPrice}
                onChange={(e) => updateItem(item.id, { unitPrice: Number(e.target.value) })}
                style={{ padding: 8, borderRadius: 6 }}
              />
              <button type="button" onClick={() => removeItem(item.id)} style={{ padding: "0 10px", borderRadius: 6 }}>
                x
              </button>
            </div>
          ))}
          <button type="button" onClick={addItemRow} style={{ padding: 8, borderRadius: 8, cursor: "pointer" }}>
            + {d.addItem}
          </button>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
            <select value={discountMode} onChange={(e) => setDiscountMode(e.target.value as DiscountMode)} style={{ padding: 8, borderRadius: 6 }}>
              <option value="none">{d.discountNone}</option>
              <option value="percentage">{d.discountPercent}</option>
              <option value="fixed">{d.discountFixed}</option>
            </select>
            <input
              type="number"
              min={0}
              step="any"
              aria-label={d.discountLabel}
              value={discountValue}
              onChange={(e) => setDiscountValue(Number(e.target.value))}
              style={{ padding: 8, borderRadius: 6 }}
            />
            <input
              type="number"
              min={0}
              step="any"
              aria-label={d.taxRateLabel}
              value={taxRatePercent}
              onChange={(e) => setTaxRatePercent(Number(e.target.value))}
              style={{ padding: 8, borderRadius: 6 }}
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 8, alignItems: "center" }}>
            <span style={{ fontSize: 13, color: "#cbd5e1" }}>Marcos de pagamento</span>
            <select
              aria-label="Marcos de pagamento"
              value={milestonePresetId}
              onChange={(e) => {
                setMilestonePresetId(e.target.value);
                const preset = MILESTONE_PRESETS.find((p) => p.id === e.target.value);
                if (preset) setPaymentTerms(preset.label);
              }}
              style={{ padding: 8, borderRadius: 6 }}
            >
              {MILESTONE_PRESETS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <textarea
            placeholder={d.notesLabel}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            style={{ padding: 8, borderRadius: 6 }}
          />

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <input
              placeholder="Aprovado por (nome / cargo)"
              value={acceptedBy}
              onChange={(e) => setAcceptedBy(e.target.value)}
              style={{ padding: 8, borderRadius: 6 }}
            />
            <input
              placeholder="Ref. aceite / data"
              value={acceptanceRef}
              onChange={(e) => setAcceptanceRef(e.target.value)}
              style={{ padding: 8, borderRadius: 6 }}
            />
          </div>

          {kind === "contract" && (
            <div style={{ display: "grid", gap: 8 }}>
              <h2 style={{ margin: "4px 0 0", fontSize: 18 }}>{d.contractSection}</h2>
              <input placeholder={d.serviceScopeLabel} value={serviceScope} onChange={(e) => setServiceScope(e.target.value)} style={{ padding: 8, borderRadius: 6 }} />
              <input placeholder={d.deliverablesLabel} value={deliverables} onChange={(e) => setDeliverables(e.target.value)} style={{ padding: 8, borderRadius: 6 }} />
              <input placeholder={d.paymentTermsLabel} value={paymentTerms} onChange={(e) => setPaymentTerms(e.target.value)} style={{ padding: 8, borderRadius: 6 }} />
              <textarea placeholder={d.clausesLabel} value={clauses} onChange={(e) => setClauses(e.target.value)} rows={3} style={{ padding: 8, borderRadius: 6 }} />
            </div>
          )}

          <div style={{ borderTop: "1px solid #334155", paddingTop: 12, display: "grid", gap: 8 }}>
            <h3 style={{ margin: 0, fontSize: 15 }}>ScopeShield (Extra Scope)</h3>
            <input placeholder="Change request" value={addendumTitle} onChange={(e) => setAddendumTitle(e.target.value)} style={{ padding: 8, borderRadius: 6 }} />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
              <input type="number" min={0} step="any" placeholder="Hours" value={addendumHours} onChange={(e) => setAddendumHours(Number(e.target.value))} style={{ padding: 8, borderRadius: 6 }} />
              <input type="number" min={0} step="any" placeholder="Rate" value={addendumRate} onChange={(e) => setAddendumRate(Number(e.target.value))} style={{ padding: 8, borderRadius: 6 }} />
              <input type="number" min={0} placeholder="Days" value={addendumDays} onChange={(e) => setAddendumDays(Number(e.target.value))} style={{ padding: 8, borderRadius: 6 }} />
            </div>
            <div style={{ fontSize: 13, color: "#cbd5e1" }}>
              +{addendum.additionalAmountFormatted} | +{addendum.extraDays}d | Approval: {addendum.requiresApproval ? "Yes" : "No"}
            </div>
          </div>

          <div style={{ borderTop: "1px solid #334155", paddingTop: 12, display: "grid", gap: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0, fontSize: 15 }}>Resumo WhatsApp / E-mail</h3>
              <button
                type="button"
                onClick={handleCopyShortMessage}
                style={{ padding: "6px 10px", borderRadius: 6, cursor: "pointer", fontSize: 12, fontWeight: 600 }}
              >
                {copiedShort ? "Resumo Copiado" : "Copiar Resumo"}
              </button>
            </div>
            <pre
              style={{
                margin: 0,
                padding: 10,
                borderRadius: 8,
                background: "#0f172a",
                color: "#e2e8f0",
                whiteSpace: "pre-wrap",
                fontSize: 12,
              }}
            >
              {shortMessage}
            </pre>
          </div>

          <div style={{ borderTop: "1px solid #334155", paddingTop: 12, display: "grid", gap: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0, fontSize: 15 }}>Payload JSON (n8n / Webhook)</h3>
              <div style={{ display: "flex", gap: 6 }}>
                <button
                  type="button"
                  onClick={handleCopyJson}
                  style={{ padding: "6px 10px", borderRadius: 6, cursor: "pointer", fontSize: 12, fontWeight: 600 }}
                >
                  {copiedJson ? "JSON Copiado" : "Copiar JSON"}
                </button>
                <button
                  type="button"
                  onClick={handleSendWebhook}
                  style={{ padding: "6px 10px", borderRadius: 6, cursor: "pointer", fontSize: 12 }}
                >
                  Enviar Webhook
                </button>
              </div>
            </div>
            <input
              placeholder="URL opcional de webhook (ex.: https://...)"
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              style={{ padding: 8, borderRadius: 6 }}
            />
            {webhookFeedback && <div style={{ fontSize: 12, color: "#94a3b8" }}>{webhookFeedback}</div>}
          </div>

          <div style={{ borderTop: "1px solid #334155", paddingTop: 12, display: "grid", gap: 6 }}>
            <h3 style={{ margin: 0, fontSize: 15 }}>Histórico Local ({archive.length})</h3>
            {archive.length === 0 ? (
              <div style={{ fontSize: 12, color: "#94a3b8" }}>Sem registos guardados ainda.</div>
            ) : (
              archive.map((rec) => (
                <div
                  key={rec.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                    background: "#0f172a",
                    padding: "6px 10px",
                    borderRadius: 6,
                    fontSize: 12,
                  }}
                >
                  <span>
                    <strong>{rec.number}</strong> · {rec.kind.toUpperCase()} · {rec.status} ({rec.updatedAt})
                  </span>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button type="button" onClick={() => handleLoadRecord(rec)} style={{ padding: "2px 8px", borderRadius: 4, cursor: "pointer" }}>
                      Abrir
                    </button>
                    <button type="button" onClick={() => handleDeleteRecord(rec.number)} style={{ padding: "2px 8px", borderRadius: 4, cursor: "pointer" }}>
                      Apagar
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section
          className="print-sheet"
          style={{
            background: "#f8fafc",
            color: "#0f172a",
            padding: 20,
            borderRadius: 12,
            display: "grid",
            gap: 14,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 700 }}>
            <span>ESTADO: {dealStatus.toUpperCase()}</span>
            <span>VALIDADE: {validUntil}</span>
          </div>

          <pre
            style={{
              margin: 0,
              whiteSpace: "pre-wrap",
              fontFamily: "monospace",
              fontSize: 13,
              lineHeight: 1.5,
            }}
          >
            {rendered.plainText}
          </pre>

          {(acceptedBy || acceptanceRef) && (
            <div style={{ borderTop: "1px solid #cbd5e1", paddingTop: 10, fontSize: 12 }}>
              <strong>Aceite / Confirmação:</strong> {acceptedBy || "—"} {acceptanceRef ? `(${acceptanceRef})` : ""}
            </div>
          )}

          <div style={{ borderTop: "1px solid #cbd5e1", paddingTop: 12 }}>
            <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8 }}>
              Marcos ({d.paymentTermsLabel}) — Total: {view.snapshot.formatted.total}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: 8 }}>
              {view.snapshot.milestones.map((m) => (
                <div
                  key={m.label}
                  style={{
                    background: "#e2e8f0",
                    padding: 8,
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                >
                  <div>{m.label} ({m.percentage}%)</div>
                  <strong>{formatMoney(m.amount, currency)}</strong>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
