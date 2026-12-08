import { Fragment, useRef, useState } from "react";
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
const EXPORT_LIMIT = 20000;

const SOURCE_LABEL: Record<AuditSource, string> = {
  painel: "Painel",
  token: "Token (sistema externo)",
  mcp: "MCP (assistente de IA)",
  login: "Entrada",
};

const SOURCE_HELP: Record<AuditSource, string> = {
  painel: "Pessoa usando a tela do Regente.",
  token: "Script ou sistema externo usando um token de integração.",
  mcp: "Assistente de IA agindo em nome do usuário.",
  login: "Tentativa de entrar no sistema.",
};

const SOURCE_TONE: Record<AuditSource, string> = {
  painel: tone.info,
  token: tone.warning,
  mcp: tone.neutral,
  login: tone.neutral,
};

// Nome da rota (como está na API) -> nome que o auditor entende.
const ENTITY_LABEL: Record<string, string> = {
  automations: "Automação",
  bots: "Bot",
  "bot-versions": "Versão de bot",
  schedules: "Agendamento",
  tasks: "Task",
  runners: "Máquina (runner)",
  "runner-configs": "Configuração de máquina",
  repositories: "Repositório",
  "env-variables": "Variável de ambiente",
  credentials: "Credencial",
  users: "Usuário",
  profiles: "Perfil de acesso",
  permissions: "Permissão",
  "api-tokens": "Token de integração",
  calendars: "Calendário",
  "exclusive-groups": "Grupo exclusivo",
  events: "Evento",
  notifications: "Chamado de erro",
  settings: "Configuração",
  maintenance: "Manutenção",
  ops: "Proteção automática",
  worker: "Cadastro de máquina",
  auth: "Entrada no sistema",
  mcp: "MCP",
};

const ACTION_LABEL: Record<string, string> = {
  create: "Criou",
  update: "Alterou",
  delete: "Apagou",
  stop: "Parou",
  cancel: "Cancelou",
  start: "Iniciou",
  run: "Executou",
  retry: "Rodou de novo",
  activate: "Ativou",
  deactivate: "Desativou",
  block: "Bloqueou",
  unblock: "Desbloqueou",
  login: "Tentou entrar",
  registration: "Cadastrou máquina",
};

const FILTER_ENTITIES = Object.entries(ENTITY_LABEL).filter(([key]) => key !== "mcp");

const EMPTY_FILTERS: AuditFilters = { user: "", source: "", method: "", entity: "", status: "", date_from: "", date_to: "", text: "" };

function entityName(entity: string | null) {
  return entity ? (ENTITY_LABEL[entity] ?? entity) : "item";
}

// O campo de data entrega "AAAA-MM-DD" (dia local); o servidor guarda em UTC.
function dayBoundary(value: string | undefined, end: boolean) {
  if (!value) return undefined;
  const date = new Date(`${value}T${end ? "23:59:59" : "00:00:00"}`);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString().replace("Z", "");
}

function isoDay(offsetDays: number) {
  const date = new Date();
  date.setDate(date.getDate() - offsetDays);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function describe(event: AuditEvent) {
  if (event.source === "login") return "Tentativa de entrada";
  const target = `${entityName(event.entity)}${event.entity_id != null ? ` #${event.entity_id}` : ""}${event.entity_label ? ` "${event.entity_label}"` : ""}`;
  if (event.method === "GET") {
    if (event.path.endsWith("/reveal")) return `Revelou a senha de ${target}`;
    return `Consultou dado sigiloso (${target})`;
  }
  const action = event.action ? (ACTION_LABEL[event.action] ?? `Executou "${event.action}" em`) : event.method;
  return `${action} · ${target}`;
}

function resultLabel(event: AuditEvent): { text: string; failed: boolean } {
  const code = event.status_code ?? 0;
  if (event.source === "login") return code < 400 ? { text: "Entrou", failed: false } : { text: "Recusado", failed: true };
  if (code >= 200 && code < 400) return { text: "Deu certo", failed: false };
  if (code === 401 || code === 403) return { text: "Negado", failed: true };
  if (code === 404) return { text: "Não encontrado", failed: true };
  if (code === 422 || code === 400) return { text: "Dados inválidos", failed: true };
  if (code >= 500) return { text: "Erro do sistema", failed: true };
  return { text: code ? `Erro ${code}` : "—", failed: true };
}

function sentence(event: AuditEvent) {
  const who = event.user_login ?? "Alguém";
  const via = event.source === "painel" ? "pelo painel" : event.source === "token" ? "por um token de integração" : event.source === "mcp" ? "pelo MCP (IA)" : "";
  const result = resultLabel(event).text.toLowerCase();
  return `${who} — ${describe(event).toLowerCase()} ${via} em ${formatDateTime(event.created_at)}, do IP ${event.ip ?? "desconhecido"}. Resultado: ${result}.`;
}

export function AuditPage() {
  const [filters, setFilters] = useState<AuditFilters>(EMPTY_FILTERS);
  // Texto digitado aparece na hora; a consulta só sai 400 ms depois da última tecla.
  const [typed, setTyped] = useState({ user: "", text: "" });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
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

  function type(patch: Partial<typeof typed>) {
    setTyped((current) => ({ ...current, ...patch }));
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => change(patch), 400);
  }

  function clearAll() {
    if (timer.current) clearTimeout(timer.current);
    setTyped({ user: "", text: "" });
    change(EMPTY_FILTERS);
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
        description="Tudo que foi alterado no sistema: quem fez, por onde (painel, token ou IA), quando e com que resultado. Também ficam registradas as consultas a dados sigilosos (revelar senha). Consultas comuns, só de leitura, não são registradas. Não há opção de editar nem apagar registros nesta tela."
        actions={
          <>
            <button type="button" onClick={() => query.refetch()} className={btn.secondary} disabled={query.isFetching}>
              <RefreshCcw className={cn("h-4 w-4", query.isFetching && "animate-spin")} />
              Atualizar
            </button>
            <button
              type="button"
              onClick={handleExport}
              className={btn.secondary}
              disabled={exporting || total === 0}
              title={total === 0 ? "Não há registros para exportar com esses filtros." : `Exporta até ${EXPORT_LIMIT.toLocaleString("pt-BR")} registros.`}
            >
              <Download className="h-4 w-4" />
              {exporting ? "Exportando..." : "Exportar CSV"}
            </button>
          </>
        }
      />

      <FilterBar hasActiveFilters={hasFilters} onClear={clearAll}>
        <SearchInput value={typed.user} onChange={(value) => type({ user: value })} placeholder="Usuário (início do login)" className="sm:w-52" />
        <select
          value={filters.source ?? ""}
          onChange={(e) => change({ source: e.target.value as AuditSource | "" })}
          aria-label="Origem"
          className={cn(select, "w-full sm:w-52")}
        >
          <option value="">Toda origem</option>
          {(Object.keys(SOURCE_LABEL) as AuditSource[]).map((key) => (
            <option key={key} value={key}>
              {SOURCE_LABEL[key]}
            </option>
          ))}
        </select>
        <select value={filters.method ?? ""} onChange={(e) => change({ method: e.target.value })} aria-label="Tipo de ação" className={cn(select, "w-full sm:w-48")}>
          <option value="">Toda ação</option>
          <option value="POST">Criou ou executou</option>
          <option value="PUT">Alterou (PUT)</option>
          <option value="PATCH">Alterou (parcial)</option>
          <option value="DELETE">Apagou</option>
          <option value="GET">Consultou dado sigiloso</option>
        </select>
        <select value={filters.entity ?? ""} onChange={(e) => change({ entity: e.target.value })} aria-label="O que foi mexido" className={cn(select, "w-full sm:w-56")}>
          <option value="">Qualquer item</option>
          {FILTER_ENTITIES.map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
        <select
          value={filters.status ?? ""}
          onChange={(e) => change({ status: e.target.value as AuditFilters["status"] })}
          aria-label="Resultado"
          className={cn(select, "w-full sm:w-40")}
        >
          <option value="">Todo resultado</option>
          <option value="ok">Deu certo</option>
          <option value="erro">Deu erro</option>
        </select>
        <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
          De
          <input type="date" value={filters.date_from ?? ""} onChange={(e) => change({ date_from: e.target.value })} className={cn(input, "w-40")} />
        </label>
        <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
          Até
          <input type="date" value={filters.date_to ?? ""} onChange={(e) => change({ date_to: e.target.value })} className={cn(input, "w-40")} />
        </label>
        <div className="flex items-center gap-1" role="group" aria-label="Atalhos de período">
          <button type="button" className={cn(btn.ghost, "h-9 px-3 text-xs")} onClick={() => change({ date_from: isoDay(0), date_to: isoDay(0) })}>
            Hoje
          </button>
          <button type="button" className={cn(btn.ghost, "h-9 px-3 text-xs")} onClick={() => change({ date_from: isoDay(6), date_to: isoDay(0) })}>
            7 dias
          </button>
          <button type="button" className={cn(btn.ghost, "h-9 px-3 text-xs")} onClick={() => change({ date_from: isoDay(29), date_to: isoDay(0) })}>
            30 dias
          </button>
        </div>
        <SearchInput value={typed.text} onChange={(value) => type({ text: value })} placeholder="Buscar no caminho ou nos dados" />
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
          <p className="px-5 pt-3 text-xs text-slate-500">
            Horários no fuso do seu computador. {total > EXPORT_LIMIT && `A exportação traz só os ${EXPORT_LIMIT.toLocaleString("pt-BR")} registros mais recentes: use o período para dividir.`}
          </p>
          <div className={table.wrap}>
            <table className={table.table}>
              <thead className={table.thead}>
                <tr>
                  <th className={table.th}>
                    <span className="sr-only">Detalhes</span>
                  </th>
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
                  const result = resultLabel(event);
                  return (
                    <Fragment key={event.id}>
                      <tr className={table.trClickable} onClick={() => setOpen(expanded ? null : event.id)}>
                        <td className={cn(table.td, "w-8")}>
                          <button
                            type="button"
                            aria-expanded={expanded}
                            aria-label={`${expanded ? "Esconder" : "Ver"} detalhes do registro ${event.id}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpen(expanded ? null : event.id);
                            }}
                            className="rounded p-0.5 text-slate-400 hover:text-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500"
                          >
                            {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                          </button>
                        </td>
                        <td className={cn(table.tdMuted, "whitespace-nowrap")}>{formatDateTime(event.created_at)}</td>
                        <td className={table.tdStrong}>{event.user_login ?? "—"}</td>
                        <td className={table.td}>
                          <span className={cn(badge, SOURCE_TONE[event.source] ?? tone.neutral)} title={SOURCE_HELP[event.source]}>
                            {SOURCE_LABEL[event.source] ?? event.source}
                            {event.source === "token" && event.token_prefix ? ` · ${event.token_prefix}` : ""}
                          </span>
                        </td>
                        <td className={table.td}>{describe(event)}</td>
                        <td className={table.td}>
                          <span className={cn(badge, result.failed ? tone.danger : tone.success)} title={`Código ${event.status_code ?? "—"}`}>
                            {result.text}
                          </span>
                        </td>
                      </tr>
                      {expanded && (
                        <tr className="bg-slate-50">
                          <td />
                          <td colSpan={5} className="px-4 py-3 text-xs text-slate-600">
                            <p className="text-sm font-medium text-slate-800">{sentence(event)}</p>
                            {event.method === "DELETE" && (
                              <p className="mt-1">
                                {event.entity_label
                                  ? `Item apagado: "${event.entity_label}" (#${event.entity_id ?? "?"}).`
                                  : `Item apagado: só o número (#${event.entity_id ?? "?"}) foi guardado; o nome não está disponível para este tipo de item.`}
                              </p>
                            )}
                            <p className="mt-2 font-medium text-slate-700">Dados enviados</p>
                            <p className="text-slate-500">Valores protegidos (senhas, tokens, chaves) aparecem como *** e não são guardados.</p>
                            <pre className="mt-1 max-h-60 overflow-auto whitespace-pre-wrap break-all rounded-lg border border-slate-200 bg-white p-2 font-mono">
                              {event.detail ?? "Nada foi enviado nesta ação (normal para apagar ou executar)."}
                            </pre>
                            <details className="mt-2">
                              <summary className="cursor-pointer font-medium text-slate-700">Detalhes técnicos</summary>
                              <dl className="mt-1 grid gap-x-6 gap-y-1 sm:grid-cols-2">
                                <div>
                                  <dt className="inline font-medium text-slate-700">Chamada: </dt>
                                  <dd className="inline font-mono">
                                    {event.method} {event.path}
                                  </dd>
                                </div>
                                <div>
                                  <dt className="inline font-medium text-slate-700">Código de resposta: </dt>
                                  <dd className="inline">{event.status_code ?? "—"}</dd>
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
                                  <dt className="inline font-medium text-slate-700">Navegador/programa: </dt>
                                  <dd className="inline">{event.user_agent ?? "—"}</dd>
                                </div>
                              </dl>
                            </details>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination
            page={page}
            totalPages={totalPages}
            total={total}
            onChange={(next) => {
              setPage(next);
              setOpen(null);
            }}
            label="registros"
          />
        </>
      )}
    </section>
  );
}
