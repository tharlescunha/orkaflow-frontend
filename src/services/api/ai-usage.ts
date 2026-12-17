import { api } from "./client";

export type AiUsagePerson = {
  email: string;
  tokens: number;
  input_tokens: number;
  output_tokens: number;
  cache_read_tokens: number;
  cache_creation_tokens: number;
  calls: number;
  sessions: number;
  new_sessions: number;
  resumed_sessions: number;
  fixed_tokens: number;
  pause_recreated_tokens: number;
  read_tool_bytes: number;
  lines_added: number;
  commits: number;
  active_cli_seconds: number;
};

export type AiUsageProject = { repo_name: string; tokens: number; by_person: Record<string, number> };
export type AiUsageModel = { model: string; tokens: number; calls: number };

export type AiUsageRisk = {
  email: string;
  level: "hit" | "near" | "watch" | "ok";
  reason: string;
  current_5h_tokens: number;
  peak_5h_tokens: number;
  peak_5h_at: string | null;
  limit_hits: number;
  last_limit_hit_at: string | null;
  observed_ceiling_tokens: number | null;
  current_pct_of_reference: number;
  peak_pct_of_ceiling: number | null;
  reference: string;
  current_7d_tokens?: number;
  peak_7d_tokens?: number;
  peak_7d_at?: string | null;
  week_ceiling_tokens?: number | null;
  rate_per_hour_tokens?: number;
  projected_hours_to_limit?: number | null;
};
export type AiUsageLimitHit = {
  email: string;
  at: string;
  model: string | null;
  repo_name: string;
  tokens_5h_before: number;
  tokens_7d_before: number;
  minutes_into_window: number | null;
};
export type AiUsageModelsOfPerson = {
  email: string;
  models: { model: string; tokens: number; output_tokens: number; calls: number }[];
};

export type AiUsageSummary = {
  days: number;
  since: string;
  until?: string | null;
  all_people?: string[];
  total_tokens: number;
  calls: number;
  people: AiUsagePerson[];
  projects: AiUsageProject[];
  models: AiUsageModel[];
  data_since?: string | null;
  risk?: AiUsageRisk[];
  limit_history?: AiUsageLimitHit[];
  models_by_person?: AiUsageModelsOfPerson[];
};

/** Filtro da tela: dias corridos (days) ou datas (from/to, formato AAAA-MM-DD, dia de Brasília), e uma pessoa opcional. */
export type AiUsageFilter = { days: number; from?: string; to?: string; email?: string };

function paramsOf(filter: AiUsageFilter) {
  return {
    days: filter.days,
    ...(filter.from ? { date_from: filter.from, date_to: filter.to || filter.from } : {}),
    ...(filter.email ? { email: filter.email } : {}),
  };
}

export async function getAiUsageSummary(filter: AiUsageFilter) {
  const response = await api.get<AiUsageSummary>("/api/v1/ai-usage/summary", { params: paramsOf(filter) });
  return response.data;
}

export type AiUsagePersonCall = {
  at: string | null;
  model: string | null;
  query_source: string | null;
  effort: string | null;
  speed: string | null;
  input_tokens: number;
  output_tokens: number;
  cache_read_tokens: number;
  cache_creation_tokens: number;
  cache_creation_1h_tokens: number;
  cost_usd: number;
  duration_ms: number | null;
  ttft_ms: number | null;
  session_id: string | null;
  repo_name: string | null;
  app_version: string | null;
  entrypoint: string | null;
  /** Demais campos que a máquina enviou (JSON), sem texto de pedidos e respostas. */
  extra: string | null;
};
export type AiUsagePersonTool = { tool_name: string; uses: number; failures: number; avg_duration_ms: number; input_bytes: number; result_bytes: number };
export type AiUsagePersonToolCall = {
  at: string | null;
  tool_name: string;
  success: boolean | null;
  duration_ms: number | null;
  input_size_bytes: number | null;
  result_size_bytes: number | null;
  file_path: string | null;
  session_id: string | null;
  extra: string | null;
};
export type AiUsagePersonSession = { session_id: string; first_at: string | null; last_at: string | null; calls: number; tokens: number; repo_name: string | null };
export type AiUsagePersonSessionStart = { at: string | null; start_type: string | null; session_id: string | null; repo_name: string | null; extra: string | null };
export type AiUsagePersonEvent = { at: string | null; event_name: string; model: string | null; attrs: string | null; session_id: string | null };
export type AiUsagePersonMetric = { metric: string; kind: string | null; total: number; records: number };

export type AiUsagePersonDetail = {
  email: string;
  since: string;
  until: string | null;
  limit: number;
  offset: number;
  calls_total: number;
  tool_calls_total: number;
  sessions_total: number;
  session_starts_total: number;
  events_total: number;
  calls: AiUsagePersonCall[];
  tools: AiUsagePersonTool[];
  tool_calls: AiUsagePersonToolCall[];
  sessions: AiUsagePersonSession[];
  session_starts: AiUsagePersonSessionStart[];
  event_counts: { event_name: string; count: number }[];
  events: AiUsagePersonEvent[];
  metrics: AiUsagePersonMetric[];
};

/** Uma aba da lista da pessoa, pedida por página (a tela abre uma aba por vez). */
export type AiUsagePersonSection = "calls" | "tools" | "sessions" | "events" | "metrics";

export async function getAiUsagePerson(filter: AiUsageFilter & { email: string }, page?: { section: AiUsagePersonSection; offset: number; limit: number }) {
  const response = await api.get<AiUsagePersonDetail>("/api/v1/ai-usage/person", { params: { ...paramsOf(filter), ...(page ?? {}) } });
  return response.data;
}

/** Sessão que não veio de um repositório Git: pode ser ligada a um projeto à mão. */
export type AiUsageUnassignedSession = {
  session_id: string;
  email: string;
  first_at: string;
  last_at: string;
  calls: number;
  tokens: number;
  repo_name: string | null;
  entrypoint: string | null;
  model: string | null;
};
export type AiUsageUnassigned = {
  total: number;
  limit: number;
  offset: number;
  tokens_total: number;
  sessions: AiUsageUnassignedSession[];
  known_projects: string[];
};
export type AiUsageAssignResult = { repo_name: string | null; sessions: number; rows_changed: Record<string, number>; rows_total: number };

export async function getAiUsageUnassigned(filter: AiUsageFilter, page: { offset: number; limit: number; include_assigned: boolean }) {
  const response = await api.get<AiUsageUnassigned>("/api/v1/ai-usage/unassigned-sessions", { params: { ...paramsOf(filter), ...page } });
  return response.data;
}

/** Grava o nome do projeto nas sessões (só onde não há repositório Git). Nome vazio limpa. */
export async function assignAiUsageProject(sessionIds: string[], repoName: string | null) {
  const response = await api.post<AiUsageAssignResult>("/api/v1/ai-usage/assign-project", { session_ids: sessionIds, repo_name: repoName });
  return response.data;
}
