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

interface UiChromeLabels {
  suiteBadge: string;
  convertToContract: string;
  saveHistory: string;
  copyText: string;
  copied: string;
  statusPrefix: string;
  statusMap: Record<DealStatus, string>;
  rateCardTitle: string;
  quickValidity: string;
  milestonesLabel: string;
  milestoneWord: string;
  acceptedByPlaceholder: string;
  acceptanceRefPlaceholder: string;
  acceptanceSheetLabel: string;
  scopeShieldTitle: string;
  changeRequestPlaceholder: string;
  hoursPlaceholder: string;
  ratePlaceholder: string;
  daysPlaceholder: string;
  approvalLabel: string;
  yesLabel: string;
  noLabel: string;
  shortSummaryTitle: string;
  copySummary: string;
  copiedSummary: string;
  addendumPrefix: string;
  webhookTitle: string;
  copyJson: string;
  copiedJson: string;
  sendWebhook: string;
  webhookUrlPlaceholder: string;
  webhookNoUrl: string;
  webhookSent: string;
  webhookFailed: string;
  webhookNetworkError: string;
  historyTitle: string;
  historyEmpty: string;
  openRecord: string;
  deleteRecord: string;
  refLabel: string;
  issueLabel: string;
  validUntilLabel: string;
  totalLabel: string;
}

const PT_CHROME: UiChromeLabels = {
  suiteBadge: "Suite B2B · Multimoeda · 7 Idiomas",
  convertToContract: "Converter em Contrato",
  saveHistory: "Guardar Histórico",
  copyText: "Copiar Texto",
  copied: "Copiado",
  statusPrefix: "Estado",
  statusMap: {
    draft: "Rascunho",
    sent: "Enviado",
    approved: "Aprovado",
    invoiced: "Faturado",
  },
  rateCardTitle: "Catálogo Comercial (Pacotes Prontos)",
  quickValidity: "Validade rápida:",
  milestonesLabel: "Marcos de pagamento",
  milestoneWord: "Marco",
  acceptedByPlaceholder: "Aprovado por (nome / cargo)",
  acceptanceRefPlaceholder: "Ref. aceite / data",
  acceptanceSheetLabel: "Aceite / Confirmação",
  scopeShieldTitle: "ScopeShield (Pedido Extra)",
  changeRequestPlaceholder: "Descrição do pedido extra",
  hoursPlaceholder: "Horas",
  ratePlaceholder: "Valor/hora",
  daysPlaceholder: "Dias",
  approvalLabel: "Aprovação",
  yesLabel: "Sim",
  noLabel: "Não",
  shortSummaryTitle: "Resumo WhatsApp / E-mail",
  copySummary: "Copiar Resumo",
  copiedSummary: "Resumo Copiado",
  addendumPrefix: "Adenda",
  webhookTitle: "Payload JSON (n8n / Webhook)",
  copyJson: "Copiar JSON",
  copiedJson: "JSON Copiado",
  sendWebhook: "Enviar Webhook",
  webhookUrlPlaceholder: "URL opcional de webhook (ex.: https://...)",
  webhookNoUrl: "Sem URL definido — usa Copiar JSON ou cola um webhook.",
  webhookSent: "Enviado",
  webhookFailed: "Falhou",
  webhookNetworkError: "Erro de rede ou CORS no destino.",
  historyTitle: "Histórico Local",
  historyEmpty: "Sem registos guardados ainda.",
  openRecord: "Abrir",
  deleteRecord: "Apagar",
  refLabel: "Ref.",
  issueLabel: "Emissão",
  validUntilLabel: "Validade",
  totalLabel: "Total",
};

const FR_CHROME: UiChromeLabels = {
  suiteBadge: "Suite B2B · Multi-devises · 7 Langues",
  convertToContract: "Convertir en Contrat",
  saveHistory: "Enregistrer Historique",
  copyText: "Copier le Texte",
  copied: "Copié",
  statusPrefix: "Statut",
  statusMap: {
    draft: "Brouillon",
    sent: "Envoyé",
    approved: "Approuvé",
    invoiced: "Facturé",
  },
  rateCardTitle: "Catalogue Commercial (Offres Prêtes)",
  quickValidity: "Validité rapide :",
  milestonesLabel: "Échéances de paiement",
  milestoneWord: "Échéance",
  acceptedByPlaceholder: "Approuvé par (nom / fonction)",
  acceptanceRefPlaceholder: "Réf. accord / date",
  acceptanceSheetLabel: "Accord / Confirmation",
  scopeShieldTitle: "ScopeShield (Demande Supplémentaire)",
  changeRequestPlaceholder: "Description de la demande supplémentaire",
  hoursPlaceholder: "Heures",
  ratePlaceholder: "Taux/heure",
  daysPlaceholder: "Jours",
  approvalLabel: "Validation",
  yesLabel: "Oui",
  noLabel: "Non",
  shortSummaryTitle: "Résumé WhatsApp / E-mail",
  copySummary: "Copier Résumé",
  copiedSummary: "Résumé Copié",
  addendumPrefix: "Avenant",
  webhookTitle: "Payload JSON (n8n / Webhook)",
  copyJson: "Copier JSON",
  copiedJson: "JSON Copié",
  sendWebhook: "Envoyer Webhook",
  webhookUrlPlaceholder: "URL optionnelle de webhook (ex. : https://...)",
  webhookNoUrl: "Aucune URL définie — utilisez Copier JSON ou collez un webhook.",
  webhookSent: "Envoyé",
  webhookFailed: "Échec",
  webhookNetworkError: "Erreur réseau ou CORS sur la cible.",
  historyTitle: "Historique Local",
  historyEmpty: "Aucun document enregistré pour le moment.",
  openRecord: "Ouvrir",
  deleteRecord: "Supprimer",
  refLabel: "Réf.",
  issueLabel: "Émission",
  validUntilLabel: "Validité",
  totalLabel: "Total",
};

const EN_CHROME: UiChromeLabels = {
  suiteBadge: "B2B Suite · Multi-Currency · 7 Languages",
  convertToContract: "Convert to Contract",
  saveHistory: "Save to History",
  copyText: "Copy Text",
  copied: "Copied",
  statusPrefix: "Status",
  statusMap: {
    draft: "Draft",
    sent: "Sent",
    approved: "Approved",
    invoiced: "Invoiced",
  },
  rateCardTitle: "RateCard (Ready Packages)",
  quickValidity: "Quick validity:",
  milestonesLabel: "Payment milestones",
  milestoneWord: "Milestone",
  acceptedByPlaceholder: "Approved by (name / role)",
  acceptanceRefPlaceholder: "Approval ref. / date",
  acceptanceSheetLabel: "Approval / Confirmation",
  scopeShieldTitle: "ScopeShield (Extra Scope)",
  changeRequestPlaceholder: "Extra scope description",
  hoursPlaceholder: "Hours",
  ratePlaceholder: "Rate/hr",
  daysPlaceholder: "Days",
  approvalLabel: "Approval",
  yesLabel: "Yes",
  noLabel: "No",
  shortSummaryTitle: "WhatsApp / Email Summary",
  copySummary: "Copy Summary",
  copiedSummary: "Summary Copied",
  addendumPrefix: "Addendum",
  webhookTitle: "JSON Payload (n8n / Webhook)",
  copyJson: "Copy JSON",
  copiedJson: "JSON Copied",
  sendWebhook: "Send Webhook",
  webhookUrlPlaceholder: "Optional webhook URL (e.g. https://...)",
  webhookNoUrl: "No URL set — use Copy JSON or paste a webhook URL.",
  webhookSent: "Sent",
  webhookFailed: "Failed",
  webhookNetworkError: "Network or CORS error on target.",
  historyTitle: "Local History",
  historyEmpty: "No saved records yet.",
  openRecord: "Open",
  deleteRecord: "Delete",
  refLabel: "Ref.",
  issueLabel: "Issued",
  validUntilLabel: "Valid until",
  totalLabel: "Total",
};

const CHROME_BY_LOCALE: Record<LocaleCode, UiChromeLabels> = {
  pt: PT_CHROME,
  kea: PT_CHROME,
  fr: FR_CHROME,
  en: EN_CHROME,
  es: EN_CHROME,
  ar: EN_CHROME,
  zh: EN_CHROME,
};

const INITIAL_ITEMS: LineItem[] = [
  { id: "item-1", description: "", quantity: 1, unitPrice: 0 },
];

const MILESTONE_PRESETS: { id: string; label: string; percentages: number[] }[] = [
  { id: "30-40-30", label: "30 / 40 / 30", percentages: [30, 40, 30] },
  { id: "50-50", label: "50 / 50", percentages: [50, 50] },
  { id: "100", label: "100%", percentages: [100] },
];

const inputStyle: React.CSSProperties = {
  padding: "9px 11px",
  borderRadius: 8,
  border: "1px solid #cbd5e1",
  background: "#ffffff",
  color: "#0f172a",
  fontSize: 13,
  width: "100%",
  boxSizing: "border-box",
};

const darkButtonStyle: React.CSSProperties = {
  padding: "8px 12px",
  borderRadius: 8,
  border: "1px solid #475569",
  background: "#0f172a",
  color: "#f8fafc",
  fontSize: 13,
  cursor: "pointer",
};

const primaryButtonStyle: React.CSSProperties = {
  padding: "8px 14px",
  borderRadius: 8,
  border: "none",
  background: "#2563eb",
  color: "#ffffff",
  fontSize: 13,
  fontWeight: 600,
  cursor: "pointer",
};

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
      items: items.filter(
        (it) =>
          it.description.trim().length > 0 ||
          (Number.isFinite(it.unitPrice) && it.unitPrice > 0)
      ),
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
  const ui = CHROME_BY_LOCALE[locale] ?? PT_CHROME;
  const isRtl = view.direction === "rtl";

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
    const statusLabel = ui.statusMap[dealStatus];
    const baseLine = `${rendered.title} (${docNumber}) [${statusLabel}] — ${ui.totalLabel}: ${view.snapshot.formatted.total}`;
    const hasAddendum = addendumTitle.trim().length > 0 || addendumHours > 0 || addendumDays > 0;
    if (!hasAddendum) return baseLine;
    return `${baseLine}\n${ui.addendumPrefix} (${addendumTitle || ui.changeRequestPlaceholder}): +${addendum.additionalAmountFormatted} | +${addendum.extraDays}d`;
  }, [rendered.title, docNumber, dealStatus, ui, view.snapshot.formatted.total, addendumTitle, addendumHours, addendumDays, addendum]);

  const d = view.dictionary;

  function formatMilestoneLocalized(rawLabel: string, index: number): string {
    const cleaned = rawLabel.replace(/^Milestone\s*\d*/i, "").trim();
    const base = `${ui.milestoneWord} ${index + 1}`;
    return cleaned ? `${base} ${cleaned}` : base;
  }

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
      setWebhookFeedback(ui.webhookNoUrl);
      return;
    }
    try {
      const res = await fetch(target, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payloadJson,
      });
      setWebhookFeedback(res.ok ? `${ui.webhookSent} (${res.status})` : `${ui.webhookFailed} (${res.status})`);
    } catch {
      setWebhookFeedback(ui.webhookNetworkError);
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
    <div dir={view.direction} style={{ maxWidth: 1280, margin: "0 auto", padding: 24 }}>
      <header
        className="no-print"
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 16,
          marginBottom: 24,
          padding: 20,
          borderRadius: 14,
          background: "#1e293b",
          border: "1px solid #334155",
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <div>
            <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: 1, color: "#60a5fa", fontWeight: 700 }}>
              {ui.suiteBadge}
            </div>
            <h1 style={{ margin: "4px 0 0", fontSize: 26, color: "#f8fafc" }}>{d.appTitle}</h1>
            <p style={{ margin: "4px 0 0", color: "#94a3b8", fontSize: 14 }}>{d.appSubtitle}</p>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
            {kind === "quote" && (
              <button type="button" onClick={handleConvertToContract} style={darkButtonStyle}>
                {ui.convertToContract}
              </button>
            )}
            <button type="button" onClick={handleSaveToArchive} style={darkButtonStyle}>
              {ui.saveHistory}
            </button>
            <button type="button" onClick={handleCopyText} style={darkButtonStyle}>
              {copied ? ui.copied : ui.copyText}
            </button>
            <button type="button" onClick={() => window.print()} style={primaryButtonStyle}>
              {d.exportPdf}
            </button>
            <button type="button" onClick={handleReset} style={darkButtonStyle}>
              {d.resetForm}
            </button>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
            gap: 10,
            paddingTop: 14,
            borderTop: "1px solid #334155",
          }}
        >
          <select
            aria-label={d.languageLabel}
            value={locale}
            onChange={(e) => setLocale(e.target.value as LocaleCode)}
            style={inputStyle}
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
            style={inputStyle}
          >
            <option value="EUR">EUR (€)</option>
            <option value="USD">USD ($)</option>
            <option value="CVE">CVE</option>
          </select>

          <select
            aria-label={d.documentTypeLabel}
            value={kind}
            onChange={(e) => setKind(e.target.value as DocumentKind)}
            style={inputStyle}
          >
            <option value="quote">{d.quoteOption}</option>
            <option value="contract">{d.contractOption}</option>
          </select>

          <select
            aria-label={ui.statusPrefix}
            value={dealStatus}
            onChange={(e) => setDealStatus(e.target.value as DealStatus)}
            style={inputStyle}
          >
            <option value="draft">{ui.statusPrefix}: {ui.statusMap.draft}</option>
            <option value="sent">{ui.statusPrefix}: {ui.statusMap.sent}</option>
            <option value="approved">{ui.statusPrefix}: {ui.statusMap.approved}</option>
            <option value="invoiced">{ui.statusPrefix}: {ui.statusMap.invoiced}</option>
          </select>
        </div>
      </header>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(380px, 1fr))", gap: 24, alignItems: "start" }}>
        <section
          className="no-print"
          style={{
            background: "#1e293b",
            padding: 20,
            borderRadius: 14,
            border: "1px solid #334155",
            display: "grid",
            gap: 14,
          }}
        >
          <div style={{ display: "grid", gap: 8 }}>
            <h2 style={{ margin: 0, fontSize: 16, color: "#f8fafc" }}>{ui.rateCardTitle}</h2>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {RATE_CARD_PACKAGES.map((pkg) => (
                <button
                  key={pkg.id}
                  type="button"
                  onClick={() => handleSelectRateCard(pkg.id)}
                  style={darkButtonStyle}
                >
                  {pkg.name} ({formatMoney(pkg.basePrice, currency)} · {pkg.estimatedDays}d)
                </button>
              ))}
            </div>
          </div>

          <div style={{ borderTop: "1px solid #334155", paddingTop: 14, display: "grid", gap: 8 }}>
            <h2 style={{ margin: 0, fontSize: 16, color: "#f8fafc" }}>{d.providerSection}</h2>
            <input placeholder={d.nameLabel} value={providerName} onChange={(e) => setProviderName(e.target.value)} style={inputStyle} />
            <input placeholder={d.taxIdLabel} value={providerTaxId} onChange={(e) => setProviderTaxId(e.target.value)} style={inputStyle} />
            <input placeholder={d.addressLabel} value={providerAddress} onChange={(e) => setProviderAddress(e.target.value)} style={inputStyle} />
            <input placeholder={d.contactLabel} value={providerContact} onChange={(e) => setProviderContact(e.target.value)} style={inputStyle} />
          </div>

          <div style={{ borderTop: "1px solid #334155", paddingTop: 14, display: "grid", gap: 8 }}>
            <h2 style={{ margin: 0, fontSize: 16, color: "#f8fafc" }}>{d.clientSection}</h2>
            <input placeholder={d.nameLabel} value={clientName} onChange={(e) => setClientName(e.target.value)} style={inputStyle} />
            <input placeholder={d.taxIdLabel} value={clientTaxId} onChange={(e) => setClientTaxId(e.target.value)} style={inputStyle} />
            <input placeholder={d.addressLabel} value={clientAddress} onChange={(e) => setClientAddress(e.target.value)} style={inputStyle} />
            <input placeholder={d.contactLabel} value={clientContact} onChange={(e) => setClientContact(e.target.value)} style={inputStyle} />
          </div>

          <div style={{ borderTop: "1px solid #334155", paddingTop: 14, display: "grid", gap: 8 }}>
            <h2 style={{ margin: 0, fontSize: 16, color: "#f8fafc" }}>{d.documentMetaSection}</h2>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
              <input placeholder={d.documentNumberLabel} value={docNumber} onChange={(e) => setDocNumber(e.target.value)} style={inputStyle} />
              <input type="date" aria-label={d.issueDateLabel} value={issueDate} onChange={(e) => setIssueDate(e.target.value)} style={inputStyle} />
              <input type="date" aria-label={d.validUntilLabel} value={validUntil} onChange={(e) => setValidUntil(e.target.value)} style={inputStyle} />
            </div>

            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <span style={{ fontSize: 12, color: "#cbd5e1" }}>{ui.quickValidity}</span>
              {[7, 14, 30].map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => handleAutoValidity(days)}
                  style={{
                    ...darkButtonStyle,
                    padding: "5px 10px",
                    fontSize: 12,
                    fontWeight: validDays === days ? 700 : 400,
                    borderColor: validDays === days ? "#60a5fa" : "#475569",
                  }}
                >
                  +{days}d
                </button>
              ))}
            </div>
          </div>

          <div style={{ borderTop: "1px solid #334155", paddingTop: 14, display: "grid", gap: 8 }}>
            <h2 style={{ margin: 0, fontSize: 16, color: "#f8fafc" }}>{d.itemsSection}</h2>
            {items.map((item) => (
              <div key={item.id} style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr auto", gap: 8 }}>
                <input
                  placeholder={d.descriptionLabel}
                  value={item.description}
                  onChange={(e) => updateItem(item.id, { description: e.target.value })}
                  style={inputStyle}
                />
                <input
                  type="number"
                  min={0}
                  aria-label={d.quantityLabel}
                  value={item.quantity}
                  onChange={(e) => updateItem(item.id, { quantity: Number(e.target.value) })}
                  style={inputStyle}
                />
                <input
                  type="number"
                  min={0}
                  step="any"
                  aria-label={d.unitPriceLabel}
                  value={item.unitPrice}
                  onChange={(e) => updateItem(item.id, { unitPrice: Number(e.target.value) })}
                  style={inputStyle}
                />
                <button type="button" onClick={() => removeItem(item.id)} style={{ ...darkButtonStyle, padding: "0 12px" }}>
                  x
                </button>
              </div>
            ))}
            <button type="button" onClick={addItemRow} style={darkButtonStyle}>
              + {d.addItem}
            </button>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
              <select value={discountMode} onChange={(e) => setDiscountMode(e.target.value as DiscountMode)} style={inputStyle}>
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
                style={inputStyle}
              />
              <input
                type="number"
                min={0}
                step="any"
                aria-label={d.taxRateLabel}
                value={taxRatePercent}
                onChange={(e) => setTaxRatePercent(Number(e.target.value))}
                style={inputStyle}
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 160px", gap: 8, alignItems: "center" }}>
              <span style={{ fontSize: 13, color: "#cbd5e1" }}>{ui.milestonesLabel}</span>
              <select
                aria-label={ui.milestonesLabel}
                value={milestonePresetId}
                onChange={(e) => {
                  setMilestonePresetId(e.target.value);
                  const preset = MILESTONE_PRESETS.find((p) => p.id === e.target.value);
                  if (preset) setPaymentTerms(preset.label);
                }}
                style={inputStyle}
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
              style={inputStyle}
            />

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <input
                placeholder={ui.acceptedByPlaceholder}
                value={acceptedBy}
                onChange={(e) => setAcceptedBy(e.target.value)}
                style={inputStyle}
              />
              <input
                placeholder={ui.acceptanceRefPlaceholder}
                value={acceptanceRef}
                onChange={(e) => setAcceptanceRef(e.target.value)}
                style={inputStyle}
              />
            </div>
          </div>

          {kind === "contract" && (
            <div style={{ borderTop: "1px solid #334155", paddingTop: 14, display: "grid", gap: 8 }}>
              <h2 style={{ margin: 0, fontSize: 16, color: "#f8fafc" }}>{d.contractSection}</h2>
              <input placeholder={d.serviceScopeLabel} value={serviceScope} onChange={(e) => setServiceScope(e.target.value)} style={inputStyle} />
              <input placeholder={d.deliverablesLabel} value={deliverables} onChange={(e) => setDeliverables(e.target.value)} style={inputStyle} />
              <input placeholder={d.paymentTermsLabel} value={paymentTerms} onChange={(e) => setPaymentTerms(e.target.value)} style={inputStyle} />
              <textarea placeholder={d.clausesLabel} value={clauses} onChange={(e) => setClauses(e.target.value)} rows={3} style={inputStyle} />
            </div>
          )}

          <div style={{ borderTop: "1px solid #334155", paddingTop: 14, display: "grid", gap: 8 }}>
            <h3 style={{ margin: 0, fontSize: 15, color: "#f8fafc" }}>{ui.scopeShieldTitle}</h3>
            <input placeholder={ui.changeRequestPlaceholder} value={addendumTitle} onChange={(e) => setAddendumTitle(e.target.value)} style={inputStyle} />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
              <input type="number" min={0} step="any" placeholder={ui.hoursPlaceholder} value={addendumHours} onChange={(e) => setAddendumHours(Number(e.target.value))} style={inputStyle} />
              <input type="number" min={0} step="any" placeholder={ui.ratePlaceholder} value={addendumRate} onChange={(e) => setAddendumRate(Number(e.target.value))} style={inputStyle} />
              <input type="number" min={0} placeholder={ui.daysPlaceholder} value={addendumDays} onChange={(e) => setAddendumDays(Number(e.target.value))} style={inputStyle} />
            </div>
            <div style={{ fontSize: 13, color: "#cbd5e1" }}>
              +{addendum.additionalAmountFormatted} | +{addendum.extraDays}d | {ui.approvalLabel}: {addendum.requiresApproval ? ui.yesLabel : ui.noLabel}
            </div>
          </div>

          <div style={{ borderTop: "1px solid #334155", paddingTop: 14, display: "grid", gap: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
              <h3 style={{ margin: 0, fontSize: 15, color: "#f8fafc" }}>{ui.shortSummaryTitle}</h3>
              <button type="button" onClick={handleCopyShortMessage} style={{ ...darkButtonStyle, padding: "6px 10px", fontSize: 12 }}>
                {copiedShort ? ui.copiedSummary : ui.copySummary}
              </button>
            </div>
            <pre
              style={{
                margin: 0,
                padding: 12,
                borderRadius: 8,
                background: "#0f172a",
                color: "#e2e8f0",
                whiteSpace: "pre-wrap",
                fontSize: 12,
                border: "1px solid #334155",
              }}
            >
              {shortMessage}
            </pre>
          </div>

          <div style={{ borderTop: "1px solid #334155", paddingTop: 14, display: "grid", gap: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <h3 style={{ margin: 0, fontSize: 15, color: "#f8fafc" }}>{ui.webhookTitle}</h3>
              <div style={{ display: "flex", gap: 6 }}>
                <button type="button" onClick={handleCopyJson} style={{ ...darkButtonStyle, padding: "6px 10px", fontSize: 12 }}>
                  {copiedJson ? ui.copiedJson : ui.copyJson}
                </button>
                <button type="button" onClick={handleSendWebhook} style={{ ...darkButtonStyle, padding: "6px 10px", fontSize: 12 }}>
                  {ui.sendWebhook}
                </button>
              </div>
            </div>
            <input
              placeholder={ui.webhookUrlPlaceholder}
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              style={inputStyle}
            />
            {webhookFeedback && <div style={{ fontSize: 12, color: "#94a3b8" }}>{webhookFeedback}</div>}
          </div>

          <div style={{ borderTop: "1px solid #334155", paddingTop: 14, display: "grid", gap: 8 }}>
            <h3 style={{ margin: 0, fontSize: 15, color: "#f8fafc" }}>{ui.historyTitle} ({archive.length})</h3>
            {archive.length === 0 ? (
              <div style={{ fontSize: 12, color: "#94a3b8" }}>{ui.historyEmpty}</div>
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
                    padding: "8px 12px",
                    borderRadius: 8,
                    border: "1px solid #334155",
                    fontSize: 12,
                  }}
                >
                  <span>
                    <strong>{rec.number}</strong> · {rec.kind.toUpperCase()} · {ui.statusMap[rec.status]} ({rec.updatedAt})
                  </span>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button type="button" onClick={() => handleLoadRecord(rec)} style={{ ...darkButtonStyle, padding: "4px 10px", fontSize: 12 }}>
                      {ui.openRecord}
                    </button>
                    <button type="button" onClick={() => handleDeleteRecord(rec.number)} style={{ ...darkButtonStyle, padding: "4px 10px", fontSize: 12 }}>
                      {ui.deleteRecord}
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
            background: "#ffffff",
            color: "#0f172a",
            padding: 28,
            borderRadius: 14,
            border: "1px solid #e2e8f0",
            boxShadow: "0 12px 30px rgba(2, 6, 23, 0.25)",
            display: "grid",
            gap: 18,
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: isRtl ? "row-reverse" : "row",
              justifyContent: "space-between",
              alignItems: "flex-start",
              gap: 12,
              paddingBottom: 14,
              borderBottom: "2px solid #0f172a",
            }}
          >
            <div style={{ textAlign: isRtl ? "right" : "left" }}>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 0.8, textTransform: "uppercase", color: "#475569" }}>
                {rendered.title}
              </div>
              <div style={{ fontSize: 20, fontWeight: 800, marginTop: 2 }}>
                {ui.refLabel} {docNumber || "—"}
              </div>
            </div>

            <div style={{ textAlign: isRtl ? "left" : "right", fontSize: 12, color: "#334155" }}>
              <div><strong>{ui.statusPrefix}:</strong> {ui.statusMap[dealStatus]}</div>
              <div><strong>{ui.issueLabel}:</strong> {issueDate || "—"}</div>
              <div><strong>{ui.validUntilLabel}:</strong> {validUntil || "—"}</div>
            </div>
          </div>

          <pre
            style={{
              margin: 0,
              whiteSpace: "pre-wrap",
              fontFamily: "system-ui, -apple-system, sans-serif",
              fontSize: 13.5,
              lineHeight: 1.6,
              color: "#0f172a",
            }}
          >
            {rendered.plainText}
          </pre>

          {(acceptedBy || acceptanceRef) && (
            <div
              style={{
                borderTop: "1px solid #cbd5e1",
                fontSize: 13,
                background: "#f8fafc",
                padding: 12,
                borderRadius: 8,
              }}
            >
              <strong>{ui.acceptanceSheetLabel}:</strong> {acceptedBy || "—"} {acceptanceRef ? `(${acceptanceRef})` : ""}
            </div>
          )}

          <div style={{ borderTop: "1px solid #cbd5e1", paddingTop: 14 }}>
            <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 10 }}>
              {ui.milestonesLabel} ({d.paymentTermsLabel}) — {ui.totalLabel}: {view.snapshot.formatted.total}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 10 }}>
              {view.snapshot.milestones.map((m, idx) => (
                <div
                  key={`${m.label}-${idx}`}
                  style={{
                    background: "#f1f5f9",
                    border: "1px solid #cbd5e1",
                    padding: 10,
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                >
                  <div style={{ color: "#475569" }}>
                    {formatMilestoneLocalized(m.label, idx)} ({m.percentage}%)
                  </div>
                  <strong style={{ fontSize: 14, color: "#0f172a" }}>
                    {formatMoney(m.amount, currency)}
                  </strong>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
