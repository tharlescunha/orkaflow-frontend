import { useQuery } from "@tanstack/react-query";

import { listQueue } from "@/services/api/queue";

/**
 * Itens da fila de entrada que esta task está processando agora (status "processing" ligados a ela).
 * Só busca quando o diálogo de parada está aberto. Falha ou permissão negada: devolve null e o aviso some.
 */
export function useReservedQueueItems(automationId: number | null | undefined, taskId: number | null | undefined, enabled: boolean) {
  const query = useQuery({
    queryKey: ["task-reserved-queue", automationId, taskId],
    queryFn: async () => {
      const data = await listQueue(automationId as number, "processing", 300);
      return data.items.filter((item) => item.task_id === taskId).length;
    },
    enabled: enabled && !!automationId && !!taskId,
    retry: false,
    staleTime: 0,
    gcTime: 0,
  });
  return query.isError ? null : (query.data ?? null);
}
