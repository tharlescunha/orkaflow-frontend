import { api } from "./client";

/** Como o custo foi obtido: valor de tabela, calculado pelo uso medido, grátis, varia com o uso, mora em outra tela, dentro de um plano ou sem preço. */
export type AzureCostKind = "fixo" | "calculado" | "gratis" | "variavel" | "ver_database" | "dentro_do_plano" | "desconhecido";

export type AzureResource = {
  id: string;
  name: string;
  type: string;
  type_label: string;
  group: string;
  resource_group: string;
  location: string | null;
  subscription: string | null;
  plan: string;
  paid: boolean | null;
  cost_usd: number | null;
  cost_kind: AzureCostKind;
  cost_note: string;
  parent_plan: string | null;
  url: string | null;
  state: string | null;
  apps_count: number | null;
  /** Uso medido que sustenta o custo calculado (ex.: "4,45 GB guardados"). */
  usage_hint?: string | null;
  description: string | null;
  owner: string | null;
};

export type AzureResourcesResponse = {
  items: AzureResource[];
  summary: {
    total_usd: number;
    resources: number;
    by_cost_kind: Partial<Record<AzureCostKind, number>>;
    cost_by_group: Record<string, number>;
    without_description: number;
  };
  usd_brl: number;
  generated_at: string;
  /** Sempre verdadeiro por enquanto: o custo é estimado pela tabela de preços, não é a fatura. */
  estimate: boolean;
};

export async function getAzureResources(refresh = false) {
  // Na primeira chamada o servidor lê a assinatura inteira e consulta os preços: pode levar alguns segundos.
  const response = await api.get<AzureResourcesResponse>("/api/v1/azure/resources", { params: refresh ? { refresh: true } : undefined, timeout: 120_000 });
  return response.data;
}

export async function saveAzureResourceNote(payload: { resource_id: string; description: string; owner: string }) {
  const response = await api.put("/api/v1/azure/resources/note", payload);
  return response.data;
}

export type AzureUsageVerdict = "sobrando" | "bom" | "no_limite" | "sem_dados";

export type AzureUsage = {
  /** O que a série mede: "CPU e memória" (planos) ou "DTU" (bancos). */
  label: string;
  /** Percentual de uso, um ponto a cada poucas horas nos últimos 7 dias (null = sem leitura). */
  series: (number | null)[];
  avg: number | null;
  p95: number | null;
  max: number | null;
  verdict: AzureUsageVerdict;
  detail: string;
  detail2: string;
};

export type AzureUsageResponse = { usage: Record<string, AzureUsage>; generated_at: string };

export async function getAzureUsage(refresh = false) {
  const response = await api.get<AzureUsageResponse>("/api/v1/azure/usage", { params: refresh ? { refresh: true } : undefined, timeout: 120_000 });
  return response.data;
}
