import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, LayoutGrid, List, Search, Square, X } from "lucide-react";
import { Link } from "react-router-dom";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { EmptyState } from "@/components/common/empty-state";
import { QueryError } from "@/components/common/query-error";
import { withApiDetail } from "@/lib/api-error";
import { formatDateTime, formatDuration, formatNumber, formatRelative } from "@/lib/format";
import { badge, btn, card, cardHeader, cardTitle, filterChip, input, table } from "@/lib/ui";
import { cn } from "@/lib/utils";
import { listContainers, stopContainer } from "@/services/api/containers";
import { toast } from "@/store/toast-store";
import type { ContainerEffectiveState, ContainerRead, ContainerScope } from "@/types/container";

import { ContainerScreen } from "./container-screen";
import { STATE_HINT, STATE_LABEL, STATE_TONE } from "./container-state";

type View = "grid" | "list";
const VIEW_KEY = "orkaflow:containers:view";
const PAGE_SIZE: Record<View, number> = { grid: 12, list: 15 };

function loadView(): View {
  try {
    return window.localStorage.getItem(VIEW_KEY) === "list" ? "list" : "grid";
  } catch {
    return "grid";
  }
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-slate-100 py-2 text-sm last:border-0">
      <dt className="shrink-0 text-slate-500">{label}</dt>
      <dd className="min-w-0 break-words text-right font-medium text-slate-800">{children}</dd>
    </div>
  );
}

/** Painel lateral com tudo de um container: tela grande, dados e o botão de parar. */
function DetailPanel({ item, scope, onClose, onStop }: { item: ContainerRead; scope: ContainerScope; onClose: () => void; onStop: () => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const canStop = scope === "active" && item.effective_state === "running" && item.task_id != null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40" role="dialog" aria-modal="true" onClick={onClose}>
      <aside className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div className="min-w-0">
            <p className="truncate text-base font-semibold text-slate-900">{item.automation_name ?? item.name}</p>
            <p className="truncate text-xs text-slate-500">{item.name}</p>
          </div>
          <button type="button" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100" onClick={onClose} aria-label="Fechar">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <ContainerScreen container={item} className="aspect-video w-full rounded-lg" />
          {item.has_frame && item.frame_at && <p className="text-xs text-slate-400">Tela de {formatRelative(item.frame_at)}</p>}

          <dl>
            <Field label="Estado">
              <span className={cn(badge, STATE_TONE[item.effective_state])} title={STATE_HINT[item.effective_state]}>
                {STATE_LABEL[item.effective_state]}
              </span>
            </Field>
            <Field label="Task">
              {item.task_id ? (
                <Link to={`/tasks/${item.task_id}`} className="underline underline-offset-2">
                  #{item.task_id}
                </Link>
              ) : (
                "—"
              )}
            </Field>
            <Field label="Servidor">{item.runner_name ?? `#${item.runner_id}`}</Field>
            <Field label="Versão do robô">
              {item.bot_version ? `${item.bot_version}${item.bot_commit ? ` · ${item.bot_commit}` : ""}` : "—"}
            </Field>
            <Field label="Imagem">
              <span className="font-mono text-xs">{item.image ?? "—"}</span>
            </Field>
            <Field label="Iniciado">{formatDateTime(item.started_at)}</Field>
            <Field label={scope === "active" ? "Rodando há" : "Durou"}>
              {item.running_seconds != null ? formatDuration(item.running_seconds) : "—"}
            </Field>
            {scope === "active" && <Field label="Último sinal">{item.last_seen_at ? formatRelative(item.last_seen_at) : "—"}</Field>}
            <Field label="CPU">{item.cpu_percent != null ? `${formatNumber(item.cpu_percent, 0)}%` : "—"}</Field>
            <Field label="Memória">{item.memory_mb != null ? `${formatNumber(item.memory_mb, 0)} MB` : "—"}</Field>
          </dl>
        </div>

        {canStop && (
          <div className="border-t border-slate-100 px-5 py-3">
            <button type="button" className={cn(btn.secondary, "w-full justify-center")} onClick={onStop}>
              <Square className="h-4 w-4" />
              Parar container
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}

/**
 * Aba "Ao vivo": as telas e a lista dos containers num lugar só (era o mesmo dado em dois blocos). Grade de telas ou
 * lista, com filtros e páginas, para continuar legível com muitos containers. O detalhe de cada um abre ao lado.
 */
export function ContainersLive() {
  const queryClient = useQueryClient();
  const [scope, setScope] = useState<ContainerScope>("active");
  const [view, setView] = useState<View>(loadView);
  const [search, setSearch] = useState("");
  const [runner, setRunner] = useState("");
  const [state, setState] = useState<"" | ContainerEffectiveState>("");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [stopTarget, setStopTarget] = useState<ContainerRead | null>(null);

  const query = useQuery({
    queryKey: ["containers", scope],
    queryFn: () => listContainers(scope),
    refetchInterval: 10_000,
  });

  const stop = useMutation({
    mutationFn: (containerId: number) => stopContainer(containerId),
    onSuccess: async (result) => {
      toast.success(result.message);
      setStopTarget(null);
      await queryClient.invalidateQueries({ queryKey: ["containers"] });
    },
    onError: (error) => {
      toast.error(withApiDetail("Não foi possível parar o container.", error));
      setStopTarget(null);
    },
  });

  function changeView(next: View) {
    setView(next);
    setPage(1);
    try {
      window.localStorage.setItem(VIEW_KEY, next);
    } catch {
      /* sem armazenamento local: só não lembra a escolha */
    }
  }

  const all = useMemo(() => query.data?.items ?? [], [query.data]);
  const runners = useMemo(() => Array.from(new Set(all.map((item) => item.runner_name ?? `#${item.runner_id}`))).sort(), [all]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return all.filter((item) => {
      if (runner && (item.runner_name ?? `#${item.runner_id}`) !== runner) return false;
      if (state && item.effective_state !== state) return false;
      if (!term) return true;
      return [item.automation_name, item.name, item.image, item.runner_name, item.task_id ? String(item.task_id) : ""]
        .filter(Boolean)
        .some((text) => String(text).toLowerCase().includes(term));
    });
  }, [all, search, runner, state]);

  const pageSize = PAGE_SIZE[view];
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const selected = selectedId != null ? (all.find((item) => item.id === selectedId) ?? null) : null;
  const filtering = search !== "" || runner !== "" || state !== "";

  return (
    <section className={card}>
      <div className={cardHeader}>
        <h2 className={cardTitle}>Containers {scope === "active" ? "ao vivo" : "destruídos"}</h2>
        <div className="flex flex-wrap items-center gap-2">
          {(["active", "removed"] as const).map((value) => (
            <button
              key={value}
              type="button"
              className={filterChip(scope === value)}
              onClick={() => {
                setScope(value);
                setPage(1);
                setSelectedId(null);
              }}
            >
              {value === "active" ? "Vivos" : "Destruídos (7 dias)"}
            </button>
          ))}
          <div className="ml-1 inline-flex overflow-hidden rounded-lg border border-slate-200" role="group" aria-label="Forma de exibição">
            <button
              type="button"
              className={cn("p-1.5", view === "grid" ? "bg-slate-900 text-white" : "bg-white text-slate-500 hover:text-slate-900")}
              onClick={() => changeView("grid")}
              aria-pressed={view === "grid"}
              title="Grade de telas"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              className={cn("p-1.5", view === "list" ? "bg-slate-900 text-white" : "bg-white text-slate-500 hover:text-slate-900")}
              onClick={() => changeView("list")}
              aria-pressed={view === "list"}
              title="Lista"
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-5 py-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            className={cn(input, "pl-9")}
            placeholder="Buscar por robô, task, imagem ou servidor"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
        </div>
        <select
          className={cn(input, "w-auto")}
          value={runner}
          onChange={(event) => {
            setRunner(event.target.value);
            setPage(1);
          }}
          aria-label="Servidor"
        >
          <option value="">Todos os servidores</option>
          {runners.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        {scope === "active" && (
          <select
            className={cn(input, "w-auto")}
            value={state}
            onChange={(event) => {
              setState(event.target.value as "" | ContainerEffectiveState);
              setPage(1);
            }}
            aria-label="Estado"
          >
            <option value="">Todos os estados</option>
            {(["running", "stopping", "no_signal", "orphan"] as const).map((value) => (
              <option key={value} value={value}>
                {STATE_LABEL[value]}
              </option>
            ))}
          </select>
        )}
        {filtering && (
          <button
            type="button"
            className={cn(btn.secondary, btn.sm)}
            onClick={() => {
              setSearch("");
              setRunner("");
              setState("");
              setPage(1);
            }}
          >
            Limpar
          </button>
        )}
      </div>

      {query.isError ? (
        <div className="p-5">
          <QueryError error={query.error} what="os containers" onRetry={() => query.refetch()} retrying={query.isFetching} />
        </div>
      ) : filtered.length === 0 && !query.isLoading ? (
        <EmptyState
          compact
          title={filtering ? "Nenhum container com esses filtros" : scope === "active" ? "Nenhum container rodando" : "Nenhum container destruído nos últimos 7 dias"}
          description={filtering ? "Limpe os filtros para ver todos." : "Os servidores Linux em modo container aparecem aqui assim que iniciam uma execução."}
        />
      ) : view === "grid" ? (
        <div className="grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {visible.map((item) => (
            <article key={item.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <ContainerScreen container={item} className="aspect-video w-full" onOpen={() => setSelectedId(item.id)} />
              <button type="button" className="block w-full space-y-1 px-3 py-2.5 text-left" onClick={() => setSelectedId(item.id)}>
                <span className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-semibold text-slate-800" title={item.automation_name ?? item.name}>
                    {item.automation_name ?? item.name}
                  </span>
                  <span className={cn(badge, STATE_TONE[item.effective_state], "shrink-0 whitespace-nowrap")}>{STATE_LABEL[item.effective_state]}</span>
                </span>
                <span className="block truncate text-xs text-slate-500">
                  {item.task_id ? `task #${item.task_id}` : item.name}
                  {item.running_seconds != null && ` · ${formatDuration(item.running_seconds)}`}
                  {item.runner_name && ` · ${item.runner_name}`}
                </span>
              </button>
            </article>
          ))}
        </div>
      ) : (
        <div className={table.wrap}>
          <table className={table.table}>
            <thead className={table.thead}>
              <tr>
                <th className={table.th}>Robô</th>
                <th className={table.th}>Estado</th>
                <th className={table.th}>Task</th>
                <th className={table.th}>Servidor</th>
                <th className={table.th}>{scope === "active" ? "Rodando há" : "Durou"}</th>
                <th className={table.th}>CPU</th>
                <th className={table.th}>Memória</th>
                {scope === "active" && <th className={table.thRight}>Ações</th>}
              </tr>
            </thead>
            <tbody>
              {visible.map((item) => (
                <tr key={item.id} className={cn(table.tr, "cursor-pointer")} onClick={() => setSelectedId(item.id)}>
                  <td className={table.tdStrong}>
                    {item.automation_name ?? item.name}
                    {item.bot_version && (
                      <p className="text-xs font-normal text-slate-600">
                        Versão {item.bot_version}
                        {item.bot_commit ? ` · commit ${item.bot_commit}` : ""}
                      </p>
                    )}
                  </td>
                  <td className={table.td}>
                    <span className={cn(badge, STATE_TONE[item.effective_state], "whitespace-nowrap")} title={STATE_HINT[item.effective_state]}>
                      {STATE_LABEL[item.effective_state]}
                    </span>
                  </td>
                  <td className={table.td}>
                    {item.task_id ? (
                      <Link to={`/tasks/${item.task_id}`} className="underline underline-offset-2" onClick={(event) => event.stopPropagation()}>
                        #{item.task_id}
                      </Link>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                  <td className={table.tdMuted}>{item.runner_name ?? `#${item.runner_id}`}</td>
                  <td className={cn(table.tdMuted, "whitespace-nowrap")}>{item.running_seconds != null ? formatDuration(item.running_seconds) : "—"}</td>
                  <td className={table.tdMuted}>{item.cpu_percent != null ? `${formatNumber(item.cpu_percent, 0)}%` : "—"}</td>
                  <td className={table.tdMuted}>{item.memory_mb != null ? `${formatNumber(item.memory_mb, 0)} MB` : "—"}</td>
                  {scope === "active" && (
                    <td className={table.tdRight}>
                      {item.effective_state === "running" && item.task_id ? (
                        <button
                          type="button"
                          className={cn(btn.secondary, btn.sm)}
                          onClick={(event) => {
                            event.stopPropagation();
                            setStopTarget(item);
                          }}
                        >
                          <Square className="h-3.5 w-3.5" />
                          Parar
                        </button>
                      ) : null}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {filtered.length > 0 && (
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
          <span>
            {filtered.length} container{filtered.length === 1 ? "" : "s"}
            {filtering && all.length !== filtered.length ? ` de ${all.length}` : ""}
          </span>
          {pageCount > 1 && (
            <div className="flex items-center gap-2">
              <button type="button" className={cn(btn.secondary, btn.sm)} disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)} aria-label="Página anterior">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span>
                Página {currentPage} de {pageCount}
              </span>
              <button type="button" className={cn(btn.secondary, btn.sm)} disabled={currentPage >= pageCount} onClick={() => setPage(currentPage + 1)} aria-label="Próxima página">
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {selected && <DetailPanel item={selected} scope={scope} onClose={() => setSelectedId(null)} onStop={() => setStopTarget(selected)} />}

      <ConfirmDialog
        open={stopTarget !== null}
        title="Parar container"
        description={
          stopTarget
            ? `Pede a parada da task #${stopTarget.task_id} (${stopTarget.name}). O robô é encerrado, o container destruído e o usuário do pool volta a ficar livre.\n\nA execução em andamento é interrompida e não continua de onde parou.`
            : undefined
        }
        confirmLabel="Parar container"
        tone="warning"
        isPending={stop.isPending}
        onConfirm={() => stopTarget && stop.mutate(stopTarget.id)}
        onCancel={() => {
          if (!stop.isPending) setStopTarget(null);
        }}
      />
    </section>
  );
}
