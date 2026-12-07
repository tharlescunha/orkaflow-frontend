import { api } from "./client";

export type QueueStatus = "pending" | "processing" | "success" | "business_error" | "system_error" | "canceled";

export type QueueItemRead = {
  id: number;
  ref: string;
  payload?: Record<string, unknown> | null;
  status: QueueStatus;
  task_id?: number | null;
  attempts: number;
  message?: string | null;
  created_at: string;
};

export type QueueListResponse = {
  automation_id: number;
  counts: Record<QueueStatus, number>;
  items: QueueItemRead[];
};

export type QueueItemInput = { ref: string; payload?: Record<string, unknown> | null };

export async function listQueue(automationId: number, status?: QueueStatus, limit = 300) {
  const response = await api.get<QueueListResponse>(`/api/v1/automations/${automationId}/queue`, {
    params: { status, limit },
  });
  return response.data;
}

export async function enqueueItems(automationId: number, items: QueueItemInput[]) {
  const response = await api.post<{ automation_id: number; added: number; duplicated: number }>(
    `/api/v1/automations/${automationId}/queue`,
    { items },
  );
  return response.data;
}

export async function cancelQueueItem(automationId: number, itemId: number) {
  const response = await api.delete<QueueItemRead>(`/api/v1/automations/${automationId}/queue/${itemId}`);
  return response.data;
}

export async function retryQueueItem(automationId: number, itemId: number) {
  const response = await api.post<QueueItemRead>(`/api/v1/automations/${automationId}/queue/${itemId}/retry`);
  return response.data;
}
