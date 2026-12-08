import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AlertTriangle, Eye, ListChecks } from "lucide-react";

import { ActionsMenu } from "@/components/common/actions-menu";
import { EmptyState } from "@/components/common/empty-state";
import { GroupedErrorsCard, ProtectionsCard } from "@/components/common/ops-cards";
import { ExportCsvButton } from "@/components/common/export-csv-button";
import { ActiveFilterChips, FilterBar, Pagination, SearchInput } from "@/components/common/filter-bar";
import { PageHeader } from "@/components/common/page-header";
import { QueryError } from "@/components/common/query-error";
import { RefreshIndicator } from "@/components/common/refresh-indicator";
import { SearchableSelect } from "@/components/common/searchable-select";
import { TableSkeleton } from "@/components/common/skeleton";
import { EMPTY, formatDateTime, formatDuration, formatTimeSmart } from "@/lib/format";
import { badge, btn, card, input, select, table, tone } from "@/lib/ui";
import { cn } from "@/lib/utils";
import { listAutomations } from "@/services/api/automations";
import { listTaskErrors, type TaskErrorRichListItem } from "@/services/api/task-errors";

const PAGE_SIZE = 10;
const REFRESH_INTERVAL_MS = 10_000;

const ERROR_CSV_HEADER = ["ID", "Task", "Automação", "Bot", "Máquina", "Tipo", "Categoria", "Mensagem", "Criado em"];

function errorCsvRow(item: TaskErrorRichListItem) {
  return [
    item.id,
    item.task_id,
    item.automation_label || item.automation_name || "",
    item.bot_name ?? "",
    item.runner_label || item.runner_name || "",
    item.error_type,
    item.error_category ?? "",
    (item.message ?? "").split("\n")[0].slice(0, 500),
    formatDateTime(item.created_at),
  ];
}

type AutomationLike = {
  id: number;
  name: string;
  label?: string | null;
  active?: boolean;
};

type ErrorCategoryOption = "" | "technical" | "business" | "timeout" | "lock" | "validation" | "dependency" | "network";

type SourceOption = "" | "worker" | "bot" | "orchestrator" | "system" | "api";

type RetryableOption = "" | "true" | "false";

// Categorias que o backend realmente grava (app/domain/enums.py: ErrorCategory).
const CATEGORY_VALUES: ErrorCategoryOption[] = ["technical", "business", "timeout", "lock", "validation", "dependency", "network"];
const SOURCE_VALUES: SourceOption[] = ["worker", "bot", "orchestrator", "system", "api"];
const RETRYABLE_VALUES: RetryableOption[] = ["true", "false"];

// Valor vindo da URL só vale se estiver na lista; link com valor inventado vira "sem filtro".
function pickOption<T extends string>(value: string | null, allowed: T[]): T | "" {
  return value !== null && (allowed as string[]).includes(value) ? (value as T) : "";
}

const CATEGORY_LABEL: Record<string, string> = {
  technical: "Técnico",
  timeout: "Tempo esgotado",
  lock: "Bloqueio",
  dependency: "Dependência",
  network: "Rede",
  business: "Negócio",
  application: "Aplicação",
  system: "Sistema",
  validation: "Validação",
  integration: "Integração",
  security: "Segurança",
};

const SOURCE_LABEL: Record<string, string> = {
  worker: "Worker",
  bot: "Bot",
  orchestrator: "Orquestrador",
  system: "Sistema",
  api: "API",
};

const STATUS_LABEL: Record<string, string> = {
  waiting: "Aguardando",
  scheduled: "Agendada",
  ready: "Pronta",
  running: "Executando",
  stop_requested: "Parada solicitada",
  forced_stop: "Parada forçada",
  finished: "Finalizada",
  error: "Erro",
  timeout: "Timeout",
  canceled: "Cancelada",
};

const CATEGORY_TONE: Record<string, string> = {
  technical: tone.danger,
  timeout: tone.warning,
  lock: tone.warning,
  dependency: tone.info,
  network: tone.info,
  validation: tone.warning,
  integration: tone.info,
  security: "border-fuchsia-200 bg-fuchsia-50 text-fuchsia-700",
  system: tone.danger,
  application: "border-violet-200 bg-violet-50 text-violet-700",
  business: tone.success,
};

function getCategoryLabel(value?: string | null) {
  const key = (value || "").toLowerCase();
  return CATEGORY_LABEL[key] ?? (value || EMPTY);
}

function getSourceLabel(value?: string | null) {
  const key = (value || "").toLowerCase();
  return SOURCE_LABEL[key] ?? (value || EMPTY);
}

function getStatusLabel(value?: string | null) {
  const key = (value || "").toLowerCase();
  return STATUS_LABEL[key] ?? (value || EMPTY);
}

function getCategoryTone(value?: string | null) {
  return CATEGORY_TONE[(value || "").toLowerCase()] ?? tone.neutral;
}

function automationLabel(item: TaskErrorRichListItem) {
  return item.automation_label?.trim() || item.automation_name || EMPTY;
}

export function TaskErrorsPage() {
  const navigate = useNavigate();

  const [searchParams, setSearchParams] = useSearchParams();

  // Os filtros vivem na URL: o link é compartilhável e o filtro sobrevive ao voltar do detalhe do erro.
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const search = searchParams.get("q") ?? "";
  const rawAutomation = searchParams.get("automation") ?? "";
  const automationFilter = /^\d+$/.test(rawAutomation) ? rawAutomation : "";
  const errorTypeFilter = searchParams.get("type") ?? "";
  const errorCategoryFilter = pickOption(searchParams.get("category"), CATEGORY_VALUES);
  const sourceFilter = pickOption(searchParams.get("source"), SOURCE_VALUES);
  const retryableFilter = pickOption(searchParams.get("retry"), RETRYABLE_VALUES);

  // Qualquer filtro novo volta para a primeira página (no handler, não em efeito).
  function updateParams(changes: Record<string, string | null>, resetPage = true) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        Object.entries(changes).forEach(([key, value]) => {
          if (value === null || value === "") next.delete(key);
          else next.set(key, value);
        });
        if (resetPage) next.delete("page");
        return next;
      },
      { replace: true }
    );
  }

  const skip = (page - 1) * PAGE_SIZE;
  const searchText = search.trim();

  const automationsQuery = useQuery({
    queryKey: ["task-errors-automations"],
    queryFn: async () => {
      const response = await listAutomations();
      return response as AutomationLike[];
    },
  });

  const errorsQuery = useQuery({
    queryKey: [
      "task-errors",
      page,
      searchText,
      automationFilter,
      errorTypeFilter,
      errorCategoryFilter,
      sourceFilter,
      retryableFilter,
    ],
    queryFn: () =>
      listTaskErrors({
        skip,
        limit: PAGE_SIZE,
        q: searchText || undefined,
        automation_id: automationFilter ? Number(automationFilter) : undefined,
        error_type: errorTypeFilter || undefined,
        error_category: errorCategoryFilter || undefined,
        source: sourceFilter || undefined,
        is_retryable: retryableFilter === "" ? undefined : retryableFilter === "true",
        ordering: "-created_at",
      }),
    refetchInterval: REFRESH_INTERVAL_MS,
    refetchIntervalInBackground: false,
    refetchOnMount: "always",
    refetchOnWindowFocus: false,
    staleTime: 0,
    gcTime: 0,
  });

  const items = errorsQuery.data?.items ?? [];
  const total = errorsQuery.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const automationOptions = useMemo(() => {
    const list = automationsQuery.data ?? [];
    return [...list]
      .sort((a, b) => (a.label?.trim() || a.name || "").localeCompare(b.label?.trim() || b.name || "", "pt-BR"))
      .map((automation) => ({ value: automation.id, label: automation.label?.trim() || automation.name }));
  }, [automationsQuery.data]);

  const selectedAutomationName = automationOptions.find((option) => String(option.value) === automationFilter)?.label;

  function changeSearch(value: string) {
    updateParams({ q: value });
  }

  function changeAutomation(value: string) {
    updateParams({ automation: value });
  }

  function changeErrorType(value: string) {
    updateParams({ type: value });
  }

  function changeCategory(value: ErrorCategoryOption) {
    updateParams({ category: value });
  }

  function changeSource(value: SourceOption) {
    updateParams({ source: value });
  }

  function changeRetryable(value: RetryableOption) {
    updateParams({ retry: value });
  }

  function setPage(next: number) {
    updateParams({ page: next <= 1 ? null : String(next) }, false);
  }

  function clearFilters() {
    updateParams({ q: null, automation: null, type: null, category: null, source: null, retry: null });
  }

  const hasActiveFilters =
    searchText !== "" ||
    automationFilter !== "" ||
    errorTypeFilter !== "" ||
    errorCategoryFilter !== "" ||
    sourceFilter !== "" ||
    retryableFilter !== "";

  const chips = [
    ...(searchText ? [{ key: "search", label: `Busca: ${searchText}`, onRemove: () => changeSearch("") }] : []),
    ...(automationFilter
      ? [{ key: "automation", label: `Automação: ${selectedAutomationName ?? `#${automationFilter}`}`, onRemove: () => changeAutomation("") }]
      : []),
    ...(errorTypeFilter ? [{ key: "type", label: `Tipo: ${errorTypeFilter}`, onRemove: () => changeErrorType("") }] : []),
    ...(errorCategoryFilter
      ? [{ key: "category", label: `Categoria: ${getCategoryLabel(errorCategoryFilter)}`, onRemove: () => changeCategory("") }]
      : []),
    ...(sourceFilter ? [{ key: "source", label: `Origem: ${getSourceLabel(sourceFilter)}`, onRemove: () => changeSource("") }] : []),
    ...(retryableFilter
      ? [{ key: "retryable", label: retryableFilter === "true" ? "Reprocessáveis" : "Sem retry", onRemove: () => changeRetryable("") }]
      : []),
  ];

  return (
    <section className={card}>
      <PageHeader
        title="Erros"
        description="Exceções registradas pelos robôs, mais recentes primeiro. Clique na linha para ver o stacktrace."
        actions={
          <>
            <RefreshIndicator
              updatedAt={errorsQuery.dataUpdatedAt}
              isFetching={errorsQuery.isFetching}
              onRefresh={() => errorsQuery.refetch()}
              intervalMs={REFRESH_INTERVAL_MS}
            />
            <ExportCsvButton
              filePrefix="erros"
              header={ERROR_CSV_HEADER}
              getRows={() => items.map(errorCsvRow)}
              disabled={items.length === 0}
              title="Baixa os erros desta página da lista (respeita os filtros) em CSV, para abrir no Excel"
            />
          </>
        }
      />

      <ProtectionsCard />
      <GroupedErrorsCard />

      <FilterBar hasActiveFilters={hasActiveFilters} onClear={clearFilters}>
        <SearchInput value={search} onChange={changeSearch} placeholder="Buscar na mensagem, stacktrace, bot ou runner" />

        <SearchableSelect<number>
          value={automationFilter ? Number(automationFilter) : ""}
          onChange={(value) => changeAutomation(value === "" ? "" : String(value))}
          options={automationOptions}
          emptyLabel="Todas as automações"
          placeholder="Todas as automações"
          searchPlaceholder="Buscar automação..."
          loading={automationsQuery.isLoading}
          className="w-full sm:w-64"
        />

        <input
          value={errorTypeFilter}
          onChange={(e) => changeErrorType(e.target.value)}
          placeholder="Tipo do erro (ex.: SAPError)"
          aria-label="Tipo do erro"
          className={cn(input, "w-full sm:w-52")}
        />

        <select
          value={errorCategoryFilter}
          onChange={(e) => changeCategory(e.target.value as ErrorCategoryOption)}
          aria-label="Categoria"
          className={cn(select, "w-full sm:w-44")}
        >
          <option value="">Todas as categorias</option>
          <option value="technical">Técnico</option>
          <option value="business">Negócio</option>
          <option value="timeout">Tempo esgotado</option>
          <option value="lock">Bloqueio</option>
          <option value="validation">Validação</option>
          <option value="dependency">Dependência</option>
          <option value="network">Rede</option>
        </select>

        <select
          value={sourceFilter}
          onChange={(e) => changeSource(e.target.value as SourceOption)}
          aria-label="Origem"
          className={cn(select, "w-full sm:w-40")}
        >
          <option value="">Todas as origens</option>
          <option value="worker">Worker</option>
          <option value="bot">Bot</option>
          <option value="orchestrator">Orquestrador</option>
          <option value="system">Sistema</option>
          <option value="api">API</option>
        </select>

        <select
          value={retryableFilter}
          onChange={(e) => changeRetryable(e.target.value as RetryableOption)}
          aria-label="Reprocessável"
          className={cn(select, "w-full sm:w-40")}
        >
          <option value="">Com e sem retry</option>
          <option value="true">Reprocessáveis</option>
          <option value="false">Sem retry</option>
        </select>
      </FilterBar>

      <ActiveFilterChips chips={chips} />

      {errorsQuery.isLoading ? (
        <TableSkeleton rows={8} columns={6} />
      ) : errorsQuery.isError ? (
        <div className="p-5">
          <QueryError error={errorsQuery.error} what="os erros" onRetry={() => errorsQuery.refetch()} retrying={errorsQuery.isFetching} />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={hasActiveFilters ? AlertTriangle : ListChecks}
          title={hasActiveFilters ? "Nenhum erro com esses filtros" : "Nenhum erro registrado"}
          description={hasActiveFilters ? "Tente outra busca ou limpe os filtros." : "Os robôs não registraram exceções até agora."}
          action={
            hasActiveFilters ? (
              <button type="button" onClick={clearFilters} className={btn.secondary}>
                Limpar filtros
              </button>
            ) : undefined
          }
        />
      ) : (
        <>
          <ul className="divide-y divide-slate-200/80 md:hidden" aria-label="Erros">
            {items.map((item) => (
              <li key={item.id} className="relative flex items-start gap-2 px-4 py-3">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-600">
                  <AlertTriangle className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/errors/${item.id}`}
                    aria-label={`Abrir erro #${item.id}`}
                    className="font-semibold text-slate-950 after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-blue-500"
                  >
                    {item.error_type || "Erro sem tipo"}
                  </Link>
                  <p className="mt-0.5 line-clamp-2 break-words text-sm text-slate-700">{item.message || EMPTY}</p>
                  <p className="mt-1 truncate text-xs text-slate-600" title={automationLabel(item)}>
                    {automationLabel(item)}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                    <span>#{item.id}</span>
                    <span>Task #{item.task_id}</span>
                    <span className="tabular-nums">{formatTimeSmart(item.created_at)}</span>
                    <span className={cn(badge, getCategoryTone(item.error_category))}>{getCategoryLabel(item.error_category)}</span>
                    <span className={cn(badge, item.is_retryable ? tone.info : tone.warning)}>
                      {item.is_retryable ? "Reprocessável" : "Sem retry"}
                    </span>
                  </div>
                </div>
                <div className="relative z-10 shrink-0">
                  <ActionsMenu
                    label={`Ações do erro #${item.id}`}
                    items={[
                      { label: "Ver detalhes", icon: Eye, onSelect: () => navigate(`/errors/${item.id}`) },
                      { label: `Ver task #${item.task_id}`, icon: ListChecks, onSelect: () => navigate(`/tasks/${item.task_id}`) },
                    ]}
                  />
                </div>
              </li>
            ))}
          </ul>

          <div className={cn(table.wrap, "hidden md:block")}>
            <table className={table.table}>
              <thead className={table.thead}>
                <tr>
                  <th className={table.th}>Erro</th>
                  <th className={table.th}>Automação / Bot</th>
                  <th className={table.th}>Task</th>
                  <th className={table.th}>Categoria</th>
                  <th className={table.th}>Origem</th>
                  <th className={table.th}>Quando</th>
                  <th className={table.thRight}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className={cn(table.trClickable, "align-top")} onClick={() => navigate(`/errors/${item.id}`)}>
                    <td className={cn(table.td, "min-w-[320px] max-w-[520px]")}>
                      <div className="flex items-start gap-3">
                        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-600">
                          <AlertTriangle className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <Link
                            to={`/errors/${item.id}`}
                            aria-label={`Abrir erro #${item.id}`}
                            onClick={(event) => event.stopPropagation()}
                            className="font-semibold text-slate-950 hover:underline"
                          >
                            {item.error_type || "Erro sem tipo"}
                          </Link>
                          <p className="mt-0.5 line-clamp-2 break-words text-sm text-slate-700" title={item.message || undefined}>
                            {item.message || EMPTY}
                          </p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                            <span>#{item.id}</span>
                            {item.code ? <span className={cn(badge, tone.neutral)}>{item.code}</span> : null}
                            <span className={cn(badge, item.is_retryable ? tone.info : tone.warning)}>
                              {item.is_retryable ? "Reprocessável" : "Sem retry"}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className={table.td}>
                      <span className={cn(table.truncate, "font-medium text-slate-900")} title={automationLabel(item)}>
                        {automationLabel(item)}
                      </span>
                      <span className="mt-0.5 block max-w-[280px] truncate text-xs text-slate-500" title={item.bot_name || undefined}>
                        {item.bot_name || EMPTY}
                        {item.bot_version_label ? ` · ${item.bot_version_label}` : ""}
                      </span>
                    </td>
                    <td className={table.td}>
                      <span className="font-medium text-slate-900">#{item.task_id}</span>
                      <span className="mt-0.5 block text-xs text-slate-500">{getStatusLabel(item.task_status)}</span>
                      <span className="block max-w-[200px] truncate text-xs text-slate-500" title={item.runner_label?.trim() || item.runner_name || undefined}>
                        {item.runner_label?.trim() || item.runner_name || "Sem runner"}
                        {item.execution_duration_seconds !== null && item.execution_duration_seconds !== undefined
                          ? ` · ${formatDuration(item.execution_duration_seconds)}`
                          : ""}
                      </span>
                    </td>
                    <td className={table.td}>
                      <span className={cn(badge, getCategoryTone(item.error_category))}>{getCategoryLabel(item.error_category)}</span>
                    </td>
                    <td className={table.tdMuted}>{getSourceLabel(item.source)}</td>
                    <td className={cn(table.tdMuted, "whitespace-nowrap tabular-nums")}>{formatTimeSmart(item.created_at)}</td>
                    <td className={table.tdRight}>
                      <ActionsMenu
                        label={`Ações do erro #${item.id}`}
                        items={[
                          { label: "Ver detalhes", icon: Eye, onSelect: () => navigate(`/errors/${item.id}`) },
                          { label: `Ver task #${item.task_id}`, icon: ListChecks, onSelect: () => navigate(`/tasks/${item.task_id}`) },
                        ]}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination page={page} totalPages={totalPages} total={total} onChange={setPage} label="erros" />
        </>
      )}
    </section>
  );
}
