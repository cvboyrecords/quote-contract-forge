import type { ForgeDocumentInput } from "./document";
import { buildDocumentSnapshot } from "./document";
import type { DocumentKind } from "./types";

export type DealStatus = "draft" | "sent" | "approved" | "invoiced";

export interface RateCardPackage {
  id: string;
  name: string;
  category: string;
  itemDescription: string;
  basePrice: number;
  estimatedDays: number;
  serviceScope: string;
  deliverables: string;
}

export const RATE_CARD_PACKAGES: RateCardPackage[] = [
  {
    id: "web-saas-mvp",
    name: "Web / SaaS MVP",
    category: "Web & Product",
    itemDescription: "Aplicação web moderna com páginas essenciais e responsividade",
    basePrice: 1200,
    estimatedDays: 14,
    serviceScope: "Arquitetura frontend, interface responsiva e preparação para deploy",
    deliverables: "Código-fonte organizado, build de produção e guia de entrega",
  },
  {
    id: "automation-n8n-ai",
    name: "Automação n8n / IA",
    category: "Automation",
    itemDescription: "Fluxo automatizado de captura, triagem e notificações",
    basePrice: 850,
    estimatedDays: 7,
    serviceScope: "Desenho de fluxo, integração de endpoints e validação operacional",
    deliverables: "Workflow configurado, documentação de uso e checklist de testes",
  },
  {
    id: "production-design",
    name: "Produção & Design",
    category: "Creative",
    itemDescription: "Pacote criativo de peças visuais e ativos de lançamento",
    basePrice: 600,
    estimatedDays: 5,
    serviceScope: "Conceito visual, adaptação de formatos e revisões acordadas",
    deliverables: "Arquivos finais prontos para uso digital e impressão",
  },
];

export function computeValidUntilDate(issueDateIso: string, validDays: number): string {
  const safeDays = Number.isFinite(validDays) && validDays > 0 ? Math.floor(validDays) : 14;
  const parts = issueDateIso.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return issueDateIso;
  }
  const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  date.setUTCDate(date.getUTCDate() + safeDays);
  return date.toISOString().slice(0, 10);
}

export function applyRateCardToDocument(
  current: ForgeDocumentInput,
  pkg: RateCardPackage,
  customPrice?: number
): ForgeDocumentInput {
  const unitPrice =
    typeof customPrice === "number" && Number.isFinite(customPrice) && customPrice >= 0
      ? customPrice
      : pkg.basePrice;

  const nextKind: DocumentKind = current.kind;
  const nextValidUntil = computeValidUntilDate(current.meta.issueDate, pkg.estimatedDays);

  return {
    ...current,
    kind: nextKind,
    meta: {
      ...current.meta,
      validUntil: nextValidUntil,
    },
    items: [
      {
        id: `pkg-${pkg.id}`,
        description: `${pkg.name} — ${pkg.itemDescription}`,
        quantity: 1,
        unitPrice,
      },
    ],
    contract: {
      ...current.contract,
      serviceScope: pkg.serviceScope,
      deliverables: pkg.deliverables,
    },
  };
}

export function buildWebhookPayload(input: ForgeDocumentInput, status: DealStatus) {
  const snapshot = buildDocumentSnapshot(input);
  return {
    dealForgeVersion: "0.3.1",
    status,
    kind: input.kind,
    locale: input.locale,
    currency: input.currency,
    meta: input.meta,
    provider: input.provider,
    client: input.client,
    totals: snapshot.pricing,
    formattedTotals: snapshot.formatted,
    milestones: snapshot.milestones,
  };
}
