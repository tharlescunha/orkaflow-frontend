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
  /** itens que batem com os filtros (situação e referência): base da paginação */
  total?: number;
  items: QueueItemRead[];
};

export type QueueItemInput = { ref: string; payload?: Record<string, unknown> | null };

export type QueueBulkResponse = {
  automation_id: number;
  affected: number;
  skipped: number;
  truncated: boolean;
};

export async function listQueue(
  automationId: number,
  status?: QueueStatus,
  limit = 300,
  options?: { ref?: string; offset?: number },
) {
  const response = await api.get<QueueListResponse>(`/api/v1/automations/${automationId}/queue`, {
    params: { status, limit, ref: options?.ref || undefined, offset: options?.offset || undefined },
  });
  return response.data;
}

/** Recoloca na fila todos os itens com erro (até 5000 por chamada). */
export async function retryAllQueueErrors(automationId: number) {
  const response = await api.post<QueueBulkResponse>(`/api/v1/automations/${automationId}/queue/retry-errors`);
  return response.data;
}

/** Retira da fila todos os itens pendentes. */
export async function cancelAllQueuePending(automationId: number) {
  const response = await api.post<QueueBulkResponse>(`/api/v1/automations/${automationId}/queue/cancel-pending`);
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
