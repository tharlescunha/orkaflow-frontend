import { api } from "./client";

export type AuditSource = "painel" | "token" | "mcp" | "login";

export type AuditEvent = {
  id: number;
  created_at: string;
  user_id: number | null;
  user_login: string | null;
  source: AuditSource;
  token_prefix: string | null;
  method: string;
  path: string;
  entity: string | null;
  entity_id: number | null;
  entity_label: string | null;
  action: string | null;
  status_code: number | null;
  ip: string | null;
  user_agent: string | null;
  detail: string | null;
  duration_ms: number | null;
};

export type AuditFilters = {
  user?: string;
  source?: AuditSource | "";
  method?: string;
  entity?: string;
  status?: "ok" | "erro" | "";
  date_from?: string;
  date_to?: string;
  text?: string;
};

function clean(filters: AuditFilters) {
  return Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== undefined && value !== ""));
}

export async function listAuditEvents(filters: AuditFilters, skip: number, limit: number) {
  const { data } = await api.get<{ items: AuditEvent[]; total: number }>("/api/v1/audit/events", {
    params: { ...clean(filters), skip, limit },
  });
  return data;
}

export async function exportAuditCsv(filters: AuditFilters): Promise<Blob> {
  const { data } = await api.get<Blob>("/api/v1/audit/events/export", {
    params: { ...clean(filters), limit: 20000 },
    responseType: "blob",
    timeout: 120_000,
  });
  return data;
}
