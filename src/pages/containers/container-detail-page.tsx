import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Square } from "lucide-react";
import { Link, useParams } from "react-router-dom";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { QueryError } from "@/components/common/query-error";
import { RefreshIndicator } from "@/components/common/refresh-indicator";
import { withApiDetail } from "@/lib/api-error";
import { formatDateTime, formatDuration, formatNumber, formatRelative } from "@/lib/format";
import { badge, btn, card, cardHeader, cardTitle } from "@/lib/ui";
import { cn } from "@/lib/utils";
import { listContainers, stopContainer } from "@/services/api/containers";
import { listTaskLogs } from "@/services/api/tasks";
import { toast } from "@/store/toast-store";
import type { ContainerRead } from "@/types/container";

import { ContainerScreen } from "./container-screen";
import { STATE_HINT, STATE_LABEL, STATE_TONE } from "./container-state";

const REFRESH_MS = 5_000;
const HISTORY_LIMIT = 60;
const LOG_LINES = 80;

type Sample = { at: number; cpu: number | null; memory: number | null };

/** Linha de pontos (últimos sinais recebidos enquanto a tela está aberta). Sem biblioteca: um SVG simples. */
function Sparkline({ values, tone }: { values: number[]; tone: string }) {
  if (values.length < 2) return <div className="h-10 text-xs text-slate-400">Coletando…</div>;
  const max = Math.max(...values, 1);
  const points = values.map((value, index) => `${(index / (values.length - 1)) * 100},${36 - (value / max) * 32}`).join(" ");
  return (
    <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="h-10 w-full" aria-hidden="true">
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" className={tone} />
    </svg>
  );
}

function Metric({ label, value, hint, children }: { label: string; value: string; hint?: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-xl font-semibold text-slate-900">{value}</p>
      {hint && <p className="text-xs text-slate-400">{hint}</p>}
      {children}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-slate-100 py-2 text-sm last:border-0">
      <dt className="shrink-0 text-slate-500">{label}</dt>
      <dd className="min-w-0 break-words text-right font-medium text-slate-800">{children}</dd>
    </div>
  );
}

const LEVEL_TONE: Record<string, string> = {
  error: "text-red-600",
  critical: "text-red-600",
  warning: "text-amber-600",
};

/**
 * Página cheia de UM container: a tela do robô grande em cima, o processamento (CPU e memória) ao lado e embaixo o que o
 * robô vai registrando na task. Atualiza sozinha enquanto o container vive.
 */
export function ContainerDetailPage() {
  const { containerId } = useParams();
  const id = Number(containerId);
  const queryClient = useQueryClient();
  const [confirmStop, setConfirmStop] = useState(false);
  const [history, setHistory] = useState<Sample[]>([]);

  const active = useQuery({ queryKey: ["containers", "active"], queryFn: () => listContainers("active"), refetchInterval: REFRESH_MS });
  const foundActive = active.data?.items.find((item) => item.id === id) ?? null;
  // Só procura entre os destruídos quando não está mais entre os vivos.
  const removed = useQuery({
    queryKey: ["containers", "removed"],
    queryFn: () => listContainers("removed"),
    enabled: active.isSuccess && !foundActive,
  });
  const container: ContainerRead | null = foundActive ?? removed.data?.items.find((item) => item.id === id) ?? null;
  const isLive = foundActive != null;

  // Ajuste durante a renderização (padrão do React): cada resposta nova da lista vira um ponto do histórico.
  const [lastSampleAt, setLastSampleAt] = useState(0);
  if (foundActive && active.dataUpdatedAt !== lastSampleAt) {
    setLastSampleAt(active.dataUpdatedAt);
    setHistory((previous) =>
      [...previous, { at: active.dataUpdatedAt, cpu: foundActive.cpu_percent, memory: foundActive.memory_mb }].slice(-HISTORY_LIMIT)
    );
  }

  const taskId = container?.task_id ?? null;
  const logs = useQuery({
    queryKey: ["task-logs", taskId, "container-page"],
    queryFn: () => listTaskLogs(taskId as number, LOG_LINES),
    enabled: taskId != null,
    refetchInterval: isLive ? REFRESH_MS : false,
  });
  const logItems = useMemo(() => [...(logs.data?.items ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at)), [logs.data]);

  const stop = useMutation({
    mutationFn: () => stopContainer(id),
    onSuccess: async (result) => {
      toast.success(result.message);
      setConfirmStop(false);
      await queryClient.invalidateQueries({ queryKey: ["containers"] });
    },
    onError: (error) => {
      toast.error(withApiDetail("Não foi possível parar o container.", error));
      setConfirmStop(false);
    },
  });

  const cpuSeries = history.map((sample) => sample.cpu ?? 0);
  const memorySeries = history.map((sample) => sample.memory ?? 0);
  const canStop = isLive && container?.effective_state === "running" && container.task_id != null;

  if (!Number.isFinite(id)) {
    return <EmptyState title="Container inválido" description="O endereço não tem um número de container." />;
  }
  if (active.isError) {
    return <QueryError error={active.error} what="o container" onRetry={() => active.refetch()} retrying={active.isFetching} />;
  }
  if (!container) {
    return (
      <section className={card}>
        <PageHeader title="Container" backTo="/containers" backLabel="Containers" />
        {active.isLoading || removed.isLoading ? (
          <p className="p-5 text-sm text-slate-500">Carregando…</p>
        ) : (
          <EmptyState compact title="Container não encontrado" description="Ele foi destruído há mais de 7 dias ou o número está errado." />
        )}
      </section>
    );
  }

  return (
    <div className="space-y-5">
      <section className={card}>
        <PageHeader
          backTo="/containers"
          backLabel="Containers"
          title={container.automation_name ?? container.name}
          description={container.name}
          meta={
            <span className={cn(badge, STATE_TONE[container.effective_state])} title={STATE_HINT[container.effective_state]}>
              {STATE_LABEL[container.effective_state]}
            </span>
          }
          actions={
            <>
              {isLive && <RefreshIndicator updatedAt={active.dataUpdatedAt} isFetching={active.isFetching} onRefresh={() => void active.refetch()} intervalMs={REFRESH_MS} />}
              {canStop && (
                <button type="button" className={btn.secondary} onClick={() => setConfirmStop(true)}>
                  <Square className="h-4 w-4" />
                  Parar container
                </button>
              )}
            </>
          }
        />

        <div className="grid gap-5 p-5 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0">
            <ContainerScreen container={container} className="aspect-video w-full rounded-xl" />
            <p className="mt-2 text-xs text-slate-400">
              {container.has_frame && container.frame_at ? `Tela recebida ${formatRelative(container.frame_at)}` : "O robô ainda não enviou tela."}
              {!isLive && " · Container destruído: esta é a última tela recebida."}
            </p>
          </div>

          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Metric label="CPU" value={container.cpu_percent != null ? `${formatNumber(container.cpu_percent, 0)}%` : "—"}>
                <Sparkline values={cpuSeries} tone="text-blue-500" />
              </Metric>
              <Metric label="Memória" value={container.memory_mb != null ? `${formatNumber(container.memory_mb, 0)} MB` : "—"}>
                <Sparkline values={memorySeries} tone="text-emerald-500" />
              </Metric>
            </div>
            <Metric
              label={isLive ? "Rodando há" : "Durou"}
              value={container.running_seconds != null ? formatDuration(container.running_seconds) : "—"}
              hint={isLive ? `Último sinal ${container.last_seen_at ? formatRelative(container.last_seen_at) : "—"}` : undefined}
            />
            <dl className="rounded-xl border border-slate-200 bg-white px-4 py-1">
              <Field label="Task">
                {container.task_id ? (
                  <Link to={`/tasks/${container.task_id}`} className="underline underline-offset-2">
                    #{container.task_id}
                  </Link>
                ) : (
                  "—"
                )}
              </Field>
              <Field label="Servidor">{container.runner_name ?? `#${container.runner_id}`}</Field>
              <Field label="Versão do robô">
                {container.bot_version ? `${container.bot_version}${container.bot_commit ? ` · ${container.bot_commit}` : ""}` : "—"}
              </Field>
              <Field label="Iniciado">{formatDateTime(container.started_at)}</Field>
              <Field label="Imagem">
                <span className="font-mono text-xs">{container.image ?? "—"}</span>
              </Field>
            </dl>
          </div>
        </div>
      </section>

      <section className={card}>
        <div className={cardHeader}>
          <h2 className={cardTitle}>O que o robô está fazendo</h2>
          {container.task_id && (
            <Link to={`/tasks/${container.task_id}`} className="text-sm font-medium text-blue-600 hover:underline">
              Abrir a task completa
            </Link>
          )}
        </div>
        {logs.isError ? (
          <div className="p-5">
            <QueryError error={logs.error} what="o log da task" onRetry={() => logs.refetch()} retrying={logs.isFetching} />
          </div>
        ) : logItems.length === 0 ? (
          <EmptyState compact title="Sem registros ainda" description="As linhas aparecem aqui conforme o robô as envia." />
        ) : (
          <ul className="max-h-96 divide-y divide-slate-100 overflow-y-auto font-mono text-xs">
            {[...logItems].reverse().map((item) => (
              <li key={item.id} className="flex gap-3 px-5 py-1.5">
                <span className="shrink-0 text-slate-400">{formatDateTime(item.created_at)}</span>
                <span className={cn("min-w-0 break-words", LEVEL_TONE[item.level.toLowerCase()] ?? "text-slate-700")}>{item.message}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={confirmStop}
        title="Parar container"
        description={`Pede a parada da task #${container.task_id} (${container.name}). O robô é encerrado, o container destruído e o usuário do pool volta a ficar livre.\n\nA execução em andamento é interrompida e não continua de onde parou.`}
        confirmLabel="Parar container"
        tone="warning"
        isPending={stop.isPending}
        onConfirm={() => stop.mutate()}
        onCancel={() => {
          if (!stop.isPending) setConfirmStop(false);
        }}
      />
    </div>
  );
}
