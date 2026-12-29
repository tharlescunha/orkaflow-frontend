import { api } from "./client";

/** Como o custo foi obtido: valor de tabela, grátis, varia com o uso, mora em outra tela, dentro de um plano ou sem preço. */
export type AzureCostKind = "fixo" | "gratis" | "variavel" | "ver_database" | "dentro_do_plano" | "desconhecido";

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
