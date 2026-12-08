import { api } from "./client";

export type BackgroundService = {
  service?: string;
  host?: string | null;
  status: "ok" | "stale" | "unknown";
  last_ok_at?: string | null;
  last_attempt_at?: string | null;
  age_seconds?: number | null;
  consecutive_failures?: number;
  last_error?: string | null;
};

export type SchemaStatus = {
  status: "ok" | "behind" | "unknown";
  head?: string | null;
  current?: string | null;
};

export type Protection = {
  kind: "breaker" | "quarantine";
  target_id: number;
  target_name: string;
  state: "open" | "half";
  opened_at: string;
  reason?: string | null;
};

export type OpsStatus = {
  background: Record<string, BackgroundService>;
  schema: SchemaStatus;
  protections: { breaker_enabled: boolean; quarantine_enabled: boolean; open: Protection[] };
};

export type ErrorGroup = {
  signature: string;
  error_type: string | null;
  count: number;
  tasks: number;
  automations: string[];
  last_at: string;
  last_task_id: number;
  sample: string;
};

export type RunnerHealthInfo = {
  runner_id: number;
  disk_free_gb: number | null;
  disk_total_gb: number | null;
  disk_free_pct: number | null;
  disk_low: boolean;
  optional_flags: string[];
  worker_started_at: string | null;
  reported_at: string;
  // Troca do token pedida e ainda não feita pelo worker (servidor antigo não manda: fica indefinido).
  token_rotation_pending?: boolean;
};

export async function getOpsStatus() {
  const response = await api.get<OpsStatus>("/api/v1/ops/status");
  return response.data;
}

export async function releaseProtection(kind: Protection["kind"], targetId: number) {
  const response = await api.post<{ ok: boolean; released: boolean }>(
    `/api/v1/ops/protections/${kind}/${targetId}/release`,
  );
  return response.data;
}

export async function getGroupedErrors(days = 7) {
  const response = await api.get<{ days: number; truncated: boolean; groups: ErrorGroup[] }>("/api/v1/ops/errors/grouped", {
    params: { days, limit: 30 },
  });
  return response.data;
}

export async function getRunnerHealthInfos() {
  const response = await api.get<{ items: RunnerHealthInfo[] }>("/api/v1/ops/runner-health");
  return response.data.items;
}

export type TokenRotation = {
  runner_id: number;
  pending: boolean;
  requested_at?: string | null;
  rotated_at?: string | null;
  old_token_still_valid?: boolean;
};

export async function getTokenRotation(runnerId: number) {
  const response = await api.get<TokenRotation>(`/api/v1/runners/${runnerId}/token-rotation`);
  return response.data;
}

export async function requestTokenRotation(runnerId: number) {
  const response = await api.post<TokenRotation>(`/api/v1/runners/${runnerId}/token-rotation`);
  return response.data;
}
