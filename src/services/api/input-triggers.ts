import { api } from "./client";

export type InputTriggerKind = "mail" | "sharepoint";

export type InputTrigger = {
  id: number;
  automation_id: number;
  kind: InputTriggerKind;
  name: string;
  mailbox?: string | null;
  sender_contains?: string | null;
  subject_contains?: string | null;
  site_id?: string | null;
  folder_path?: string | null;
  active: boolean;
  cursor_at?: string | null;
  needs_task: boolean;
  last_checked_at?: string | null;
  last_error?: string | null;
  created_at: string;
};

export type InputTriggerCreate = {
  automation_id: number;
  kind: InputTriggerKind;
  name: string;
  mailbox?: string | null;
  sender_contains?: string | null;
  subject_contains?: string | null;
  site_id?: string | null;
  folder_path?: string | null;
  active?: boolean;
};

export type InputTriggerStatus = { graph_configured: boolean; poll_seconds: number };
export type InputTriggerTestResult = { ok: boolean; message: string; amostra: Record<string, unknown>[] };

export async function getInputTriggerStatus() {
  const response = await api.get<InputTriggerStatus>("/api/v1/input-triggers/status");
  return response.data;
}

export async function listInputTriggers(automationId: number) {
  const response = await api.get<InputTrigger[]>("/api/v1/input-triggers", { params: { automation_id: automationId } });
  return response.data;
}

export async function createInputTrigger(payload: InputTriggerCreate) {
  const response = await api.post<InputTrigger>("/api/v1/input-triggers", payload);
  return response.data;
}

export async function updateInputTrigger(id: number, payload: Partial<Pick<InputTriggerCreate, "active" | "name">>) {
  const response = await api.patch<InputTrigger>(`/api/v1/input-triggers/${id}`, payload);
  return response.data;
}

export async function deleteInputTrigger(id: number) {
  await api.delete(`/api/v1/input-triggers/${id}`);
}

export async function testInputTrigger(id: number) {
  const response = await api.post<InputTriggerTestResult>(`/api/v1/input-triggers/${id}/test`);
  return response.data;
}
