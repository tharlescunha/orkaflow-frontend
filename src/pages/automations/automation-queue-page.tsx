import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, ListPlus, RotateCcw, Upload, X } from "lucide-react";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { EmptyState } from "@/components/common/empty-state";
import { ExportCsvButton } from "@/components/common/export-csv-button";
import { SearchInput } from "@/components/common/filter-bar";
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
  cancelAllQueuePending,
  cancelQueueItem,
  enqueueItems,
  listQueue,
  retryAllQueueErrors,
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
const PAGE_SIZE = 100;
const ERROR_STATUSES: QueueStatus[] = ["business_error", "system_error"];
const EXPORT_MAX_PER_STATUS = 1000;

export function AutomationQueuePage() {
  const params = useParams<{ automationId: string }>();
  const automationId = Number(params.automationId);
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);

  const textRef = useRef<HTMLTextAreaElement>(null);

  const [filter, setFilter] = useState<QueueStatus | "all">("all");
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState(""); // busca já "assentada" (espera a pessoa parar de digitar)
  const [page, setPage] = useState(0);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [bulkAction, setBulkAction] = useState<"retry" | "cancel" | null>(null);
  const [text, setText] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const automationQuery = useQuery({
    queryKey: ["automation", automationId],
    queryFn: () => getAutomation(automationId),
    enabled: Number.isFinite(automationId) && automationId > 0,
  });

  useEffect(() => {
    const id = window.setTimeout(() => {
      setTerm(search.trim());
      setPage(0);
    }, 400);
    return () => window.clearTimeout(id);
  }, [search]);

  const queueQuery = useQuery({
    queryKey: ["automation-queue", automationId, "list", filter, term, page],
    queryFn: () =>
      listQueue(automationId, filter === "all" ? undefined : filter, PAGE_SIZE, {
        ref: term || undefined,
        offset: page * PAGE_SIZE,
      }),
    enabled: Number.isFinite(automationId) && automationId > 0,
    refetchInterval: REFRESH_MS,
    refetchIntervalInBackground: false,
    placeholderData: (previous) => previous, // evita piscar a tabela ao trocar de página
  });

  const data = queueQuery.data;
  const counts = data?.counts;
  const total = counts ? Object.values(counts).reduce((a, b) => a + b, 0) : 0;
  const errorCount = counts ? counts.business_error + counts.system_error : 0;
  const pendingCount = counts?.pending ?? 0;
  const filteredTotal = data?.total ?? data?.items.length ?? 0;
  const pageCount = Math.max(1, Math.ceil(filteredTotal / PAGE_SIZE));
  const hasSearchOrFilter = filter !== "all" || term !== "";

  // Itens com erro para o CSV: só busca quando há erro; fica em cache e é refeito ao atualizar a tela.
  const errorsQuery = useQuery({
    queryKey: ["automation-queue", automationId, "errors"],
    queryFn: async () => {
      const lists = await Promise.all(
        ERROR_STATUSES.map((status) => listQueue(automationId, status, EXPORT_MAX_PER_STATUS)),
      );
      return lists.flatMap((list) => list.items).sort((a, b) => a.id - b.id);
    },
    enabled: Number.isFinite(automationId) && automationId > 0 && errorCount > 0,
    staleTime: 30_000,
  });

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

  const bulkMutation = useMutation({
    mutationFn: (action: "retry" | "cancel") =>
      action === "retry" ? retryAllQueueErrors(automationId) : cancelAllQueuePending(automationId),
    onSuccess: (result, action) => {
      const skipped =
        result.skipped > 0 ? ` ${result.skipped} ficaram de fora por já existir item pendente com a mesma referência.` : "";
      const more = result.truncated ? " Ainda há itens: repita a ação." : "";
      toast.success(
        action === "retry"
          ? `${result.affected} item(ns) recolocado(s) na fila.${skipped}${more}`
          : `${result.affected} item(ns) retirado(s) da fila.`,
      );
      setBulkAction(null);
      setPage(0);
      refresh();
    },
    onError: (error) => {
      setBulkAction(null);
      toast.error(getApiErrorMessage(error, "Não foi possível aplicar a ação a todos os itens."));
      refresh();
    },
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
    if (text.trim()) {
      setPendingFile(file); // pergunta antes de substituir o que já foi escrito
      return;
    }
    await loadFile(file);
  }

  async function loadFile(file: File) {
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

  function focusAddBox() {
    textRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    textRef.current?.focus();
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
            <button
              type="button"
              className={filterChip(filter === "all")}
              onClick={() => {
                setFilter("all");
                setPage(0);
              }}
            >
              Todos{counts ? ` (${total})` : ""}
            </button>
            {(Object.keys(STATUS_LABEL) as QueueStatus[]).map((status) => (
              <button
                key={status}
                type="button"
                className={filterChip(filter === status)}
                onClick={() => {
                  setFilter(status);
                  setPage(0);
                }}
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
            ref={textRef}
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
          <div className="flex flex-wrap items-center gap-2">
            <SearchInput value={search} onChange={setSearch} placeholder="Buscar por referência" className="sm:w-56" />
            <ExportCsvButton
              filePrefix={`fila-erros-automacao-${automationId}`}
              header={["Referência", "Situação", "Mensagem", "Tentativas", "Execução", "Criado em", "Dados"]}
              getRows={() =>
                (errorsQuery.data ?? []).map((item) => [
                  item.ref,
                  STATUS_LABEL[item.status],
                  item.message,
                  item.attempts,
                  item.task_id ? `#${item.task_id}` : "",
                  formatDateTime(item.created_at),
                  item.payload ? JSON.stringify(item.payload) : "",
                ])
              }
              disabled={errorCount === 0 || errorsQuery.isFetching || !errorsQuery.data?.length}
              title={`Baixa os itens com erro (até ${EXPORT_MAX_PER_STATUS} de cada tipo) em CSV, para abrir no Excel`}
            />
            <button
              type="button"
              className={btn.secondary}
              disabled={errorCount === 0 || bulkMutation.isPending}
              title={errorCount === 0 ? "Não há itens com erro" : "Volta para a fila todos os itens com erro"}
              onClick={() => setBulkAction("retry")}
            >
              <RotateCcw className="h-4 w-4" />
              Recolocar todos com erro{errorCount > 0 ? ` (${errorCount})` : ""}
            </button>
            <button
              type="button"
              className={btn.secondary}
              disabled={pendingCount === 0 || bulkMutation.isPending}
              title={pendingCount === 0 ? "Não há itens pendentes" : "Retira da fila todos os itens pendentes"}
              onClick={() => setBulkAction("cancel")}
            >
              <X className="h-4 w-4" />
              Retirar todos pendentes{pendingCount > 0 ? ` (${pendingCount})` : ""}
            </button>
          </div>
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
            {hasSearchOrFilter ? (
              <EmptyState
                title="Nenhum item encontrado"
                description={
                  term
                    ? `Nenhum item com a referência "${term}"${filter !== "all" ? " nesta situação" : ""}. Confira o texto ou mude a situação.`
                    : "Nenhum item nesta situação."
                }
                action={
                  <button
                    type="button"
                    className={btn.secondary}
                    onClick={() => {
                      setSearch("");
                      setTerm("");
                      setFilter("all");
                      setPage(0);
                    }}
                  >
                    Limpar busca e filtro
                  </button>
                }
              />
            ) : (
              <EmptyState
                title="A fila está vazia"
                description="Quando houver itens, cada execução reserva uma parte deles e o robô processa um a um. Sem itens na fila, a automação roda como sempre. Coloque itens aqui ou deixe um gatilho (e-mail ou pasta) enchê-la sozinho."
                action={
                  <div className="flex flex-wrap justify-center gap-2">
                    <button type="button" className={btn.primary} onClick={focusAddBox}>
                      <ListPlus className="h-4 w-4" />
                      Adicionar itens
                    </button>
                    <Link to={`/automations/${automationId}/triggers`} className={btn.secondary}>
                      Ver gatilhos
                    </Link>
                  </div>
                }
              />
            )}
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
        {data && data.items.length > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
            <span>
              Mostrando {page * PAGE_SIZE + 1} a {page * PAGE_SIZE + data.items.length} de {filteredTotal}
              {term ? ` com "${term}"` : ""}
            </span>
            {pageCount > 1 ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className={cn(btn.secondary, btn.sm)}
                  disabled={page === 0}
                  onClick={() => setPage((current) => Math.max(0, current - 1))}
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Anterior
                </button>
                <span className="tabular-nums">
                  Página {page + 1} de {pageCount}
                </span>
                <button
                  type="button"
                  className={cn(btn.secondary, btn.sm)}
                  disabled={page + 1 >= pageCount}
                  onClick={() => setPage((current) => current + 1)}
                >
                  Próxima
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </section>

      <ConfirmDialog
        open={pendingFile !== null}
        title="Substituir o texto escrito?"
        description={`O que está escrito na caixa será trocado pelo conteúdo do arquivo "${pendingFile?.name ?? ""}". Isso não envia nada para a fila ainda.`}
        confirmLabel="Substituir"
        tone="warning"
        onCancel={() => setPendingFile(null)}
        onConfirm={() => {
          const file = pendingFile;
          setPendingFile(null);
          if (file) void loadFile(file);
        }}
      />

      <ConfirmDialog
        open={bulkAction !== null}
        title={bulkAction === "retry" ? "Recolocar todos com erro" : "Retirar todos pendentes"}
        description={
          bulkAction === "retry"
            ? `Recolocar na fila ${errorCount} item(ns) com erro? Eles voltam a pendente com as tentativas zeradas. Se já existir um item pendente com a mesma referência, ele não é duplicado e fica de fora.`
            : `Retirar da fila ${pendingCount} item(ns) pendente(s)? Eles ficam como cancelados (não são apagados) e dá para recolocar um a um depois. Itens já em andamento não são tocados.`
        }
        confirmLabel={bulkAction === "retry" ? "Recolocar todos" : "Retirar todos"}
        tone={bulkAction === "cancel" ? "danger" : "default"}
        isPending={bulkMutation.isPending}
        onCancel={() => setBulkAction(null)}
        onConfirm={() => bulkAction && bulkMutation.mutate(bulkAction)}
      />
    </div>
  );
}
