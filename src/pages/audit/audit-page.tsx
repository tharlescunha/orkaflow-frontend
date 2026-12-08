import { Fragment, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, ChevronRight, Download, RefreshCcw, ScrollText } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { FilterBar, Pagination, SearchInput } from "@/components/common/filter-bar";
import { PageHeader } from "@/components/common/page-header";
import { QueryError } from "@/components/common/query-error";
import { TableSkeleton } from "@/components/common/skeleton";
import { withApiDetail } from "@/lib/api-error";
import { formatDateTime } from "@/lib/format";
import { badge, btn, card, input, select, table, tone } from "@/lib/ui";
import { cn } from "@/lib/utils";
import { exportAuditCsv, listAuditEvents, type AuditEvent, type AuditFilters, type AuditSource } from "@/services/api/audit";
import { toast } from "@/store/toast-store";

const PAGE_SIZE = 50;

const SOURCE_LABEL: Record<AuditSource, string> = {
  painel: "Painel",
  token: "Token (API)",
  mcp: "MCP (IA)",
  login: "Entrada",
};

const SOURCE_TONE: Record<AuditSource, string> = {
  painel: tone.info,
  token: tone.warning,
  mcp: tone.neutral,
  login: tone.neutral,
};

const ACTION_LABEL: Record<string, string> = { create: "Criou", update: "Alterou", delete: "Apagou" };

const EMPTY_FILTERS: AuditFilters = { user: "", source: "", method: "", entity: "", status: "", date_from: "", date_to: "", text: "" };

// O campo de data entrega "AAAA-MM-DD" (dia local); o servidor guarda em UTC.
function dayBoundary(value: string | undefined, end: boolean) {
  if (!value) return undefined;
  const date = new Date(`${value}T${end ? "23:59:59" : "00:00:00"}`);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString().replace("Z", "");
}

function describe(event: AuditEvent) {
  if (event.method === "GET") {
    if (event.path.endsWith("/reveal")) return `Revelou senha · ${event.entity ?? ""} #${event.entity_id ?? ""}`;
    return `Consultou dado sigiloso · ${event.path}`;
  }
  const action = event.action ? (ACTION_LABEL[event.action] ?? event.action) : event.method;
  const target = [event.entity, event.entity_id != null ? `#${event.entity_id}` : null].filter(Boolean).join(" ");
  return `${action}${target ? ` · ${target}` : ""}`;
}

export function AuditPage() {
  const [filters, setFilters] = useState<AuditFilters>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<number | null>(null);
  const [exporting, setExporting] = useState(false);

  // Datas viram limites de dia só na hora de consultar.
  const apiFilters: AuditFilters = {
    ...filters,
    date_from: dayBoundary(filters.date_from, false),
    date_to: dayBoundary(filters.date_to, true),
  };

  const query = useQuery({
    queryKey: ["audit-events", apiFilters, page],
    queryFn: () => listAuditEvents(apiFilters, (page - 1) * PAGE_SIZE, PAGE_SIZE),
    retry: false,
  });

  const items = query.data?.items ?? [];
  const total = query.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const hasFilters = Object.values(filters).some((value) => value);

  function change(patch: Partial<AuditFilters>) {
    setFilters((current) => ({ ...current, ...patch }));
    setPage(1);
    setOpen(null);
  }

  async function handleExport() {
    setExporting(true);
    try {
      const blob = await exportAuditCsv(apiFilters);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "auditoria.csv";
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      toast.error(withApiDetail("Não foi possível exportar a auditoria.", error));
    } finally {
      setExporting(false);
    }
  }

  return (
    <section className={card}>
      <PageHeader
        title="Auditoria"
        description="Tudo que foi alterado no sistema: quem fez, por onde (painel, token ou IA), quando e com que resultado. Os registros não podem ser editados nem apagados por aqui."
        actions={
          <>
            <button type="button" onClick={() => query.refetch()} className={btn.secondary} disabled={query.isFetching}>
              <RefreshCcw className={cn("h-4 w-4", query.isFetching && "animate-spin")} />
              Atualizar
            </button>
            <button type="button" onClick={handleExport} className={btn.secondary} disabled={exporting || total === 0}>
              <Download className="h-4 w-4" />
              {exporting ? "Exportando..." : "Exportar CSV"}
            </button>
          </>
        }
      />

      <FilterBar hasActiveFilters={hasFilters} onClear={() => change(EMPTY_FILTERS)}>
        <SearchInput value={filters.user ?? ""} onChange={(value) => change({ user: value })} placeholder="Usuário (login)" className="sm:w-48" />
        <select
          value={filters.source ?? ""}
          onChange={(e) => change({ source: e.target.value as AuditSource | "" })}
          aria-label="Origem"
          className={cn(select, "w-full sm:w-40")}
        >
          <option value="">Toda origem</option>
          <option value="painel">Painel</option>
          <option value="token">Token (API)</option>
          <option value="mcp">MCP (IA)</option>
          <option value="login">Entrada</option>
        </select>
        <select value={filters.method ?? ""} onChange={(e) => change({ method: e.target.value })} aria-label="Método" className={cn(select, "w-full sm:w-36")}>
          <option value="">Toda ação</option>
          <option value="POST">Criar/executar</option>
          <option value="PUT">Alterar (PUT)</option>
          <option value="PATCH">Alterar (PATCH)</option>
          <option value="DELETE">Apagar</option>
          <option value="GET">Consulta sigilosa (revelar senha)</option>
        </select>
        <input
          value={filters.entity ?? ""}
          onChange={(e) => change({ entity: e.target.value.trim() })}
          placeholder="Entidade (ex.: automations)"
          aria-label="Entidade"
          className={cn(input, "w-full sm:w-52")}
        />
        <select
          value={filters.status ?? ""}
          onChange={(e) => change({ status: e.target.value as AuditFilters["status"] })}
          aria-label="Resultado"
          className={cn(select, "w-full sm:w-36")}
        >
          <option value="">Todo resultado</option>
          <option value="ok">Deu certo</option>
          <option value="erro">Deu erro</option>
        </select>
        <input type="date" value={filters.date_from ?? ""} onChange={(e) => change({ date_from: e.target.value })} aria-label="De" className={cn(input, "w-full sm:w-40")} />
        <input type="date" value={filters.date_to ?? ""} onChange={(e) => change({ date_to: e.target.value })} aria-label="Até" className={cn(input, "w-full sm:w-40")} />
        <SearchInput value={filters.text ?? ""} onChange={(value) => change({ text: value })} placeholder="Buscar no caminho ou detalhe" />
      </FilterBar>

      {query.isLoading ? (
        <TableSkeleton rows={8} columns={6} />
      ) : query.isError ? (
        <div className="p-5">
          <QueryError error={query.error} what="a auditoria" onRetry={() => query.refetch()} retrying={query.isFetching} />
        </div>
      ) : total === 0 ? (
        <EmptyState
          icon={ScrollText}
          title={hasFilters ? "Nenhum registro com esses filtros" : "Ainda não há registros"}
          description={
            hasFilters
              ? "Tente outros filtros ou limpe a busca."
              : "Quando alguém criar, alterar, apagar ou executar algo, aparece aqui."
          }
        />
      ) : (
        <>
          <div className={table.wrap}>
            <table className={table.table}>
              <thead className={table.thead}>
                <tr>
                  <th className={table.th} />
                  <th className={table.th}>Quando</th>
                  <th className={table.th}>Quem</th>
                  <th className={table.th}>Origem</th>
                  <th className={table.th}>O que</th>
                  <th className={table.th}>Resultado</th>
                </tr>
              </thead>
              <tbody>
                {items.map((event) => {
                  const expanded = open === event.id;
                  const failed = (event.status_code ?? 0) >= 400;
                  return (
                    <Fragment key={event.id}>
                      <tr className={table.trClickable} onClick={() => setOpen(expanded ? null : event.id)}>
                        <td className={cn(table.td, "w-8")}>
                          {expanded ? <ChevronDown className="h-4 w-4 text-slate-400" /> : <ChevronRight className="h-4 w-4 text-slate-400" />}
                        </td>
                        <td className={cn(table.tdMuted, "whitespace-nowrap")}>{formatDateTime(event.created_at)}</td>
                        <td className={table.tdStrong}>{event.user_login ?? "—"}</td>
                        <td className={table.td}>
                          <span className={cn(badge, SOURCE_TONE[event.source] ?? tone.neutral)}>{SOURCE_LABEL[event.source] ?? event.source}</span>
                        </td>
                        <td className={table.td}>{event.source === "login" ? "Tentativa de entrada" : describe(event)}</td>
                        <td className={table.td}>
                          <span className={cn(badge, failed ? tone.danger : tone.success)}>{event.status_code ?? "—"}</span>
                        </td>
                      </tr>
                      {expanded && (
                        <tr className="bg-slate-50">
                          <td />
                          <td colSpan={5} className="px-4 py-3 text-xs text-slate-600">
                            <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
                              <div>
                                <dt className="inline font-medium text-slate-700">Chamada: </dt>
                                <dd className="inline font-mono">
                                  {event.method} {event.path}
                                </dd>
                              </div>
                              <div>
                                <dt className="inline font-medium text-slate-700">IP: </dt>
                                <dd className="inline">{event.ip ?? "—"}</dd>
                              </div>
                              {event.token_prefix && (
                                <div>
                                  <dt className="inline font-medium text-slate-700">Token: </dt>
                                  <dd className="inline font-mono">{event.token_prefix}…</dd>
                                </div>
                              )}
                              <div>
                                <dt className="inline font-medium text-slate-700">Duração: </dt>
                                <dd className="inline">{event.duration_ms != null ? `${event.duration_ms} ms` : "—"}</dd>
                              </div>
                              <div className="sm:col-span-2">
                                <dt className="inline font-medium text-slate-700">Navegador: </dt>
                                <dd className="inline">{event.user_agent ?? "—"}</dd>
                              </div>
                            </dl>
                            <p className="mt-2 font-medium text-slate-700">Dados enviados (segredos aparecem como ***)</p>
                            <pre className="mt-1 max-h-60 overflow-auto whitespace-pre-wrap break-all rounded-lg border border-slate-200 bg-white p-2 font-mono">
                              {event.detail ?? "Sem corpo."}
                            </pre>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination page={page} totalPages={totalPages} total={total} onChange={(next) => { setPage(next); setOpen(null); }} label="registros" />
        </>
      )}
    </section>
  );
}
