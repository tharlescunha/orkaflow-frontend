export type ContainerEffectiveState = "running" | "stopping" | "removed" | "no_signal" | "orphan";
export type ContainerScope = "active" | "removed" | "all";

export type ContainerRead = {
  id: number;
  runner_id: number;
  runner_name: string | null;
  task_id: number | null;
  task_status: string | null;
  automation_id: number | null;
  automation_name: string | null;
  bot_version: string | null;
  bot_commit: string | null;
  name: string;
  image: string | null;
  state: string;
  effective_state: ContainerEffectiveState;
  started_at: string | null;
  last_seen_at: string | null;
  removed_at: string | null;
  running_seconds: number | null;
  cpu_percent: number | null;
  memory_mb: number | null;
};

export type ContainerStopResult = { requested: boolean; message: string; task_id: number | null };

export type ContainerSummary = { running: number; stopping: number; no_signal: number; orphan: number };

export type ContainerList = { summary: ContainerSummary; items: ContainerRead[] };
