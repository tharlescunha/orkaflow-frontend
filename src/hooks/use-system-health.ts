import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { listRunners, type RunnerRead } from "@/services/api/runners";
import { listTasks, type TaskListItem } from "@/services/api/tasks";
import { listTaskErrors } from "@/services/api/task-errors";
import { getDatabaseAlerts, type DatabaseAlert } from "@/services/api/dbstatus";
import { getOpsStatus } from "@/services/api/ops";
import {
  STUCK_TASK_MINUTES,
  describeRunnerProblem,
  getRunnerHealth,
  minutesSince,
  parseApiDate,
} from "@/lib/health";

export const HEALTH_POLL_MS = 20_000;
// Bancos: a leitura é mais pesada (conecta em cada banco), então confere a cada minuto.
const DB_ALERT_POLL_MS = 60_000;
// Respostas que significam "este usuário/servidor não tem Database Status": para de perguntar.
const DB_ALERT_STOP_STATUSES = [401, 403, 404, 503];
const DAY_MS = 24 * 60 * 60 * 1000;

const pollOptions = {
  refetchInterval: HEALTH_POLL_MS,
  refetchIntervalInBackground: false,
} as const;

export type ProblemRunner = {
  runner: RunnerRead;
  reason: string;
};

export type StuckTask = {
  task: TaskListItem;
  minutes: number;
};

export type OpsProblem = {
  key: string;
  label: string;
  to: string;
};

export type SystemHealth = {
  opsProblems: OpsProblem[];
  failedTasks: TaskListItem[];
  problemDatabases: DatabaseAlert[];
  problemRunners: ProblemRunner[];
  stuckTasks: StuckTask[];
  errors24h: number;
  total: number;
  isLoading: boolean;
};

function taskReferenceDate(task: TaskListItem) {
  return task.finished_at ?? task.last_update_at ?? task.created_at;
}

export function useSystemHealth(): SystemHealth {
  const runnersQuery = useQuery({
    queryKey: ["health", "runners"],
    queryFn: () => listRunners({ limit: 200 }),
    ...pollOptions,
  });

  const failedQuery = useQuery({
    queryKey: ["health", "failed-tasks"],
    queryFn: () =>
      // Execuções de teste/desenvolvimento não contam como falha (nem no menu, nem no aviso do topo).
      listTasks({ statuses: ["error", "timeout", "forced_stop"], is_test: false, limit: 200 }),
    ...pollOptions,
  });

  const pendingQuery = useQuery({
    queryKey: ["health", "pending-tasks"],
    queryFn: () => listTasks({ statuses: ["waiting", "ready"], limit: 200 }),
    ...pollOptions,
  });

  const errorsQuery = useQuery({
    queryKey: ["health", "errors-24h"],
    queryFn: () =>
      listTaskErrors({
        limit: 1,
        start_date: new Date(Date.now() - DAY_MS).toISOString(),
      }),
    ...pollOptions,
  });

  const dbAlertsQuery = useQuery({
    queryKey: ["health", "db-alerts"],
    queryFn: getDatabaseAlerts,
    retry: false,
    staleTime: 30_000,
    refetchIntervalInBackground: false,
    refetchInterval: (query) => {
      const status = (query.state.error as { response?: { status?: number } } | null)?.response?.status;
      return status && DB_ALERT_STOP_STATUSES.includes(status) ? false : DB_ALERT_POLL_MS;
    },
  });

  // Serviços em segundo plano e versão do banco (servidor antigo responde 404: para de perguntar).
  const opsQuery = useQuery({
    queryKey: ["ops", "status"],
    queryFn: getOpsStatus,
    retry: false,
    staleTime: 30_000,
    refetchIntervalInBackground: false,
    refetchInterval: (query) => {
      const status = (query.state.error as { response?: { status?: number } } | null)?.response?.status;
      return status && DB_ALERT_STOP_STATUSES.includes(status) ? false : DB_ALERT_POLL_MS;
    },
  });
  const opsData = opsQuery.data;

  const runners = runnersQuery.data;
  const problemDatabases = dbAlertsQuery.data?.items;
  const failedItems = failedQuery.data?.items;
  const pendingItems = pendingQuery.data?.items;
  const dataUpdatedAt = Math.max(
    runnersQuery.dataUpdatedAt,
    failedQuery.dataUpdatedAt,
    pendingQuery.dataUpdatedAt
  );

  return useMemo(() => {
    // referencia de tempo = momento do ultimo poll (recalcula a cada 20s)
    const now = dataUpdatedAt;

    const failedTasks = (failedItems ?? []).filter((task) => {
      const date = parseApiDate(taskReferenceDate(task));
      return date !== null && now - date.getTime() <= DAY_MS;
    });

    const problemRunners: ProblemRunner[] = [];
    for (const runner of runners ?? []) {
      const reason = describeRunnerProblem(getRunnerHealth(runner, now));
      if (reason) problemRunners.push({ runner, reason });
    }

    const stuckTasks: StuckTask[] = [];
    for (const task of pendingItems ?? []) {
      const since = task.requested_start_at ?? task.created_at;
      const parsed = parseApiDate(since);
      if (!parsed || parsed.getTime() > now) continue; // agendada para o futuro
      const minutes = minutesSince(since, now) ?? 0;
      if (minutes >= STUCK_TASK_MINUTES) stuckTasks.push({ task, minutes });
    }

    const databases = problemDatabases ?? [];

    const opsProblems: OpsProblem[] = [];
    for (const [name, info] of Object.entries(opsData?.background ?? {})) {
      if (info.status === "stale") {
        opsProblems.push({ key: `servico:${name}`, label: `Serviço "${name}" parou de dar sinal`, to: "/status/database" });
      }
    }
    if (opsData?.schema.status === "behind") {
      opsProblems.push({ key: "schema", label: "O banco está com migrações pendentes", to: "/status/database" });
    }

    return {
      opsProblems,
      failedTasks,
      problemDatabases: databases,
      problemRunners,
      stuckTasks,
      errors24h: errorsQuery.data?.total ?? 0,
      total: failedTasks.length + problemRunners.length + stuckTasks.length + databases.length + opsProblems.length,
      isLoading:
        runnersQuery.isLoading || failedQuery.isLoading || pendingQuery.isLoading,
    };
  }, [
    runners,
    failedItems,
    pendingItems,
    problemDatabases,
    opsData,
    dataUpdatedAt,
    errorsQuery.data?.total,
    runnersQuery.isLoading,
    failedQuery.isLoading,
    pendingQuery.isLoading,
  ]);
}
