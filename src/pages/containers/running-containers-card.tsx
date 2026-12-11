import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Square } from "lucide-react";
import { Link } from "react-router-dom";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { EmptyState } from "@/components/common/empty-state";
import { QueryError } from "@/components/common/query-error";
import { withApiDetail } from "@/lib/api-error";
import { formatDateTime, formatDuration, formatNumber, formatRelative } from "@/lib/format";
import { badge, btn, card, cardHeader, cardTitle, filterChip, table, tone } from "@/lib/ui";
import { cn } from "@/lib/utils";
import { listContainers, stopContainer } from "@/services/api/containers";
import { toast } from "@/store/toast-store";
import type { ContainerEffectiveState, ContainerRead, ContainerScope } from "@/types/container";

const STATE_LABEL: Record<ContainerEffectiveState, string> = {
  running: "Rodando",
  stopping: "Parando",
  removed: "Destruído",
  no_signal: "Sem sinal",
  orphan: "Órfão",
};
const STATE_TONE: Record<ContainerEffectiveState, string> = {
  running: tone.success,
  stopping: tone.warning,
  removed: tone.neutral,
  no_signal: tone.warning,
  orphan: tone.danger,
};
const STATE_HINT: Partial<Record<ContainerEffectiveState, string>> = {
  no_signal: "O worker do servidor parou de informar há mais de 90 s (caiu ou sem rede).",
  orphan: "A task já terminou e o container continua. O worker o destrói na próxima partida.",
};

/** Containers que os servidores Linux informaram. Só leitura: parar um container pelo painel ainda não existe. */
export function RunningContainersCard() {
  const queryClient = useQueryClient();
  const [scope, setScope] = useState<ContainerScope>("active");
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

  const summary = query.data?.summary;
  const items = query.data?.items ?? [];

  return (
    <section className={card}>
      <div className={cardHeader}>
        <h2 className={cardTitle}>Containers em execução</h2>
        <div className="flex flex-wrap items-center gap-2">
          {summary && summary.no_signal > 0 && <span className={cn(badge, tone.warning)}>{summary.no_signal} sem sinal</span>}
          {summary && summary.orphan > 0 && (
            <span className={cn(badge, tone.danger)}>
              {summary.orphan} órfão{summary.orphan === 1 ? "" : "s"}
            </span>
          )}
          {(["active", "removed"] as const).map((value) => (
            <button key={value} type="button" className={filterChip(scope === value)} onClick={() => setScope(value)}>
              {value === "active" ? "Vivos" : "Destruídos (7 dias)"}
            </button>
          ))}
        </div>
      </div>

      {query.isError ? (
        <div className="p-5">
          <QueryError error={query.error} what="os containers" onRetry={() => query.refetch()} retrying={query.isFetching} />
        </div>
      ) : items.length === 0 && !query.isLoading ? (
        <EmptyState
          compact
          title={scope === "active" ? "Nenhum container rodando" : "Nenhum container destruído nos últimos 7 dias"}
          description="Os servidores Linux em modo container aparecem aqui assim que iniciam uma execução."
        />
      ) : (
        <div className={table.wrap}>
          <table className={table.table}>
            <thead className={table.thead}>
              <tr>
                <th className={table.th}>Container</th>
                <th className={table.th}>Estado</th>
                <th className={table.th}>Task / automação</th>
                <th className={table.th}>Servidor</th>
                <th className={table.th}>{scope === "active" ? "Rodando há" : "Durou"}</th>
                <th className={table.th}>CPU</th>
                <th className={table.th}>Memória</th>
                {scope === "active" && <th className={table.thRight}>Ações</th>}
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className={table.tr}>
                  <td className={table.tdStrong}>
                    {item.name}
                    {item.bot_version && (
                      <p className="text-xs font-normal text-slate-600">
                        Versão {item.bot_version}
                        {item.bot_commit ? ` · commit ${item.bot_commit}` : ""}
                      </p>
                    )}
                    {item.image && (
                      <p className="max-w-[220px] truncate text-xs font-normal text-slate-500" title={item.image}>
                        {item.image}
                      </p>
                    )}
                  </td>
                  <td className={table.td}>
                    <span
                      className={cn(badge, STATE_TONE[item.effective_state], "whitespace-nowrap")}
                      title={STATE_HINT[item.effective_state]}
                    >
                      {STATE_LABEL[item.effective_state]}
                    </span>
                  </td>
                  <td className={table.td}>
                    {item.task_id ? (
                      <Link to={`/tasks/${item.task_id}`} className="underline underline-offset-2">
                        task #{item.task_id}
                      </Link>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                    {item.automation_name && <p className="text-xs text-slate-500">{item.automation_name}</p>}
                  </td>
                  <td className={table.tdMuted}>{item.runner_name ?? `#${item.runner_id}`}</td>
                  <td className={cn(table.tdMuted, "whitespace-nowrap")} title={formatDateTime(item.started_at)}>
                    {item.running_seconds != null ? formatDuration(item.running_seconds) : "—"}
                    {scope === "active" && item.last_seen_at && <p className="text-xs">visto {formatRelative(item.last_seen_at)}</p>}
                  </td>
                  <td className={table.tdMuted}>{item.cpu_percent != null ? `${formatNumber(item.cpu_percent, 0)}%` : "—"}</td>
                  <td className={table.tdMuted}>{item.memory_mb != null ? `${formatNumber(item.memory_mb, 0)} MB` : "—"}</td>
                  {scope === "active" && (
                    <td className={table.tdRight}>
                      {item.effective_state === "running" && item.task_id ? (
                        <button type="button" className={cn(btn.secondary, btn.sm)} onClick={() => setStopTarget(item)}>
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
