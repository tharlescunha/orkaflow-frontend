import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { ListPlus, RotateCcw, Upload, X } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { QueryError } from "@/components/common/query-error";
import { RefreshIndicator } from "@/components/common/refresh-indicator";
import { TableSkeleton } from "@/components/common/skeleton";
import { getApiErrorMessage } from "@/lib/api-error";
import { formatDateTime } from "@/lib/format";
import { chunkItems, parseQueueInput } from "@/lib/queue-input";
import { badge, btn, card, cardBody, cardHeader, cardTitle, filterChip, hint, table, textarea, tone } from "@/lib/ui";
import { cn } from "@/lib/utils";
import { getAutomation } from "@/services/api/automations";
import {
  cancelQueueItem,
  enqueueItems,
  listQueue,
  retryQueueItem,
  type QueueItemRead,
  type QueueStatus,
} from "@/services/api/queue";
import { toast } from "@/store/toast-store";

const STATUS_LABEL: Record<QueueStatus, string> = {
  pending: "Pendente",
  processing: "Em andamento",
  success: "Sucesso",
  business_error: "Erro de negócio",
  system_error: "Erro de aplicação",
  canceled: "Cancelado",
};

const STATUS_TONE: Record<QueueStatus, string> = {
  pending: tone.info,
  processing: tone.warning,
  success: tone.success,
  business_error: tone.warning,
  system_error: tone.danger,
  canceled: tone.neutral,
};

const REFRESH_MS = 10_000;

export function AutomationQueuePage() {
  const params = useParams<{ automationId: string }>();
  const automationId = Number(params.automationId);
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);

  const [filter, setFilter] = useState<QueueStatus | "all">("all");
  const [text, setText] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const automationQuery = useQuery({
    queryKey: ["automation", automationId],
    queryFn: () => getAutomation(automationId),
    enabled: Number.isFinite(automationId) && automationId > 0,
  });

  const queueQuery = useQuery({
    queryKey: ["automation-queue", automationId, filter],
    queryFn: () => listQueue(automationId, filter === "all" ? undefined : filter),
    enabled: Number.isFinite(automationId) && automationId > 0,
    refetchInterval: REFRESH_MS,
    refetchIntervalInBackground: false,
  });

  const data = queueQuery.data;
  const counts = data?.counts;
  const total = counts ? Object.values(counts).reduce((a, b) => a + b, 0) : 0;

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: ["automation-queue", automationId] });
  }

  const sentRef = useRef(0);

  const addMutation = useMutation({
    mutationFn: async (items: ReturnType<typeof parseQueueInput>["items"]) => {
      let added = 0;
      let duplicated = 0;
      sentRef.current = 0;
      for (const chunk of chunkItems(items)) {
        const result = await enqueueItems(automationId, chunk);
        added += result.added;
        duplicated += result.duplicated;
        sentRef.current += chunk.length;
      }
      return { added, duplicated };
    },
    onSuccess: ({ added, duplicated }) => {
      toast.success(
        duplicated > 0
          ? `${added} item(ns) na fila; ${duplicated} ignorado(s) por já estarem pendentes.`
          : `${added} item(ns) na fila.`,
      );
      setText("");
      setFormError(null);
      refresh();
    },
    onError: (error) => {
      const base = getApiErrorMessage(error, "Não foi possível colocar os itens na fila.");
      toast.error(
        sentRef.current > 0
          ? `${base} Os primeiros ${sentRef.current} itens já entraram; envie de novo: os repetidos são ignorados.`
          : base,
      );
      refresh();
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (itemId: number) => cancelQueueItem(automationId, itemId),
    onSuccess: () => {
      toast.success("Item retirado da fila.");
      refresh();
    },
    onError: (error) => toast.error(getApiErrorMessage(error, "Não foi possível cancelar o item.")),
  });

  const retryMutation = useMutation({
    mutationFn: (itemId: number) => retryQueueItem(automationId, itemId),
    onSuccess: () => {
      toast.success("Item recolocado na fila.");
      refresh();
    },
    onError: (error) => toast.error(getApiErrorMessage(error, "Não foi possível recolocar o item.")),
  });

  function handleAdd() {
    const parsed = parseQueueInput(text);
    if (parsed.error) {
      setFormError(parsed.error);
      return;
    }
    setFormError(null);
    addMutation.mutate(parsed.items);
  }

  async function handleFile(file: File | undefined) {
    if (!file) return;
    if (fileRef.current) fileRef.current.value = ""; // permite escolher o mesmo arquivo de novo
    if (file.size > 5 * 1024 * 1024) {
      setFormError("Arquivo grande demais (máximo 5 MB). Divida em partes.");
      return;
    }
    if (text.trim() && !window.confirm("Substituir o que já está escrito pelo conteúdo do arquivo?")) return;
    try {
      const bytes = await file.arrayBuffer();
      let content: string;
      try {
        content = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
      } catch {
        content = new TextDecoder("windows-1252").decode(bytes); // CSV do Excel em português costuma não ser UTF-8
      }
      setText(content);
      setFormError(null);
    } catch {
      setFormError("Não foi possível ler o arquivo.");
    }
  }

  function renderActions(item: QueueItemRead) {
    if (item.status === "pending") {
      return (
        <button
          type="button"
          className={cn(btn.secondary, btn.sm)}
          disabled={cancelMutation.isPending}
          onClick={() => cancelMutation.mutate(item.id)}
        >
          <X className="h-3.5 w-3.5" />
          Retirar
        </button>
      );
    }
    if (item.status === "business_error" || item.status === "system_error" || item.status === "canceled") {
      return (
        <button
          type="button"
          className={cn(btn.secondary, btn.sm)}
          disabled={retryMutation.isPending}
          onClick={() => retryMutation.mutate(item.id)}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Recolocar
        </button>
      );
    }
    return null;
  }

  const automationName = automationQuery.data?.name ?? `Automação #${automationId}`;

  return (
    <div className="space-y-6">
      <section className={card}>
        <PageHeader
          title={`Fila de entrada · ${automationName}`}
          description="Itens que as execuções desta automação vão processar. A fila não dispara execução: use agendamento, gatilho ou Executar agora."
          backTo={`/automations/${automationId}`}
          backLabel="Voltar para a automação"
          actions={
            <RefreshIndicator
              updatedAt={queueQuery.dataUpdatedAt}
              isFetching={queueQuery.isFetching}
              onRefresh={refresh}
            />
          }
        />

        <div className={cardBody}>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={filterChip(filter === "all")} onClick={() => setFilter("all")}>
              Todos{counts ? ` (${total})` : ""}
            </button>
            {(Object.keys(STATUS_LABEL) as QueueStatus[]).map((status) => (
              <button
                key={status}
                type="button"
                className={filterChip(filter === status)}
                onClick={() => setFilter(status)}
              >
                {STATUS_LABEL[status]}
                {counts ? ` (${counts[status] ?? 0})` : ""}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className={card}>
        <div className={cardHeader}>
          <h2 className={cardTitle}>Adicionar itens</h2>
        </div>
        <div className={cn(cardBody, "space-y-3")}>
          <textarea
            className={textarea}
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={'Uma referência por linha (a linha inteira), ou CSV com a coluna "ref" no cabeçalho, ou JSON: [{"ref": "PED-1", "payload": {"valor": 10}}]'}
            spellCheck={false}
          />
          <p className={hint}>
            CSV: precisa ter a coluna <code>ref</code> no cabeçalho; ela identifica o item e as outras colunas viram os dados que o robô lê com{" "}
            <code>maestro.queue</code>. Referência igual a um item pendente ou em andamento é ignorada.
          </p>
          {formError ? <p className="text-xs font-medium text-red-600">{formError}</p> : null}
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btn.primary} disabled={addMutation.isPending || !text.trim()} onClick={handleAdd}>
              <ListPlus className="h-4 w-4" />
              {addMutation.isPending ? "Enviando..." : "Colocar na fila"}
            </button>
            <button type="button" className={btn.secondary} onClick={() => fileRef.current?.click()}>
              <Upload className="h-4 w-4" />
              Carregar arquivo (CSV, JSON, TXT)
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.json,.txt,text/csv,application/json,text/plain"
              className="hidden"
              onChange={(event) => void handleFile(event.target.files?.[0])}
            />
          </div>
        </div>
      </section>

      <section className={card}>
        <div className={cardHeader}>
          <h2 className={cardTitle}>Itens</h2>
          {data && total > data.items.length && filter === "all" ? (
            <span className="text-xs text-slate-500">Mostrando os primeiros {data.items.length} de {total}</span>
          ) : null}
        </div>
        {queueQuery.isLoading ? (
          <div className={cardBody}>
            <TableSkeleton rows={4} columns={6} />
          </div>
        ) : queueQuery.isError ? (
          <div className={cardBody}>
            <QueryError error={queueQuery.error} what="a fila" onRetry={refresh} retrying={queueQuery.isFetching} />
          </div>
        ) : !data || data.items.length === 0 ? (
          <div className={cardBody}>
            <EmptyState
              title={filter === "all" ? "Fila vazia" : "Nenhum item nesta situação"}
              description="Automação sem itens na fila executa como sempre."
            />
          </div>
        ) : (
          <div className={table.wrap}>
            <table className={table.table}>
              <thead className={table.thead}>
                <tr>
                  <th className={table.th}>Situação</th>
                  <th className={table.th}>Referência</th>
                  <th className={table.th}>Dados</th>
                  <th className={table.th}>Execução</th>
                  <th className={table.th}>Tentativas</th>
                  <th className={table.th}>Mensagem</th>
                  <th className={table.thRight}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((item) => {
                  const payloadText = item.payload ? JSON.stringify(item.payload) : "";
                  return (
                    <tr key={item.id} className={table.tr}>
                      <td className={table.td}>
                        <span className={cn(badge, STATUS_TONE[item.status])}>{STATUS_LABEL[item.status]}</span>
                      </td>
                      <td className={cn(table.tdStrong, "font-mono")}>{item.ref}</td>
                      <td className={table.tdMuted}>
                        <span className={table.truncate} title={payloadText || undefined}>
                          {payloadText || "---"}
                        </span>
                      </td>
                      <td className={table.td}>
                        {item.task_id ? (
                          <Link to={`/tasks/${item.task_id}`} className="font-medium text-blue-600 hover:underline">
                            #{item.task_id}
                          </Link>
                        ) : (
                          "---"
                        )}
                      </td>
                      <td className={table.tdMuted}>{item.attempts}</td>
                      <td className={table.tdMuted} title={`Criado em ${formatDateTime(item.created_at)}`}>
                        <span className={table.truncate}>{item.message || "---"}</span>
                      </td>
                      <td className={table.tdRight}>{renderActions(item)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
