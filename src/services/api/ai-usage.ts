import { api } from "./client";

export type AiUsagePerson = {
  email: string;
  tokens: number;
  input_tokens: number;
  output_tokens: number;
  cache_read_tokens: number;
  cache_creation_tokens: number;
  calls: number;
  sessions: number;
  new_sessions: number;
  resumed_sessions: number;
  fixed_tokens: number;
  pause_recreated_tokens: number;
  read_tool_bytes: number;
  lines_added: number;
  commits: number;
  active_cli_seconds: number;
};

export type AiUsageProject = { repo_name: string; tokens: number; by_person: Record<string, number> };
export type AiUsageModel = { model: string; tokens: number; calls: number };

export type AiUsageSummary = {
  days: number;
  since: string;
  total_tokens: number;
  calls: number;
  people: AiUsagePerson[];
  projects: AiUsageProject[];
  models: AiUsageModel[];
};

export async function getAiUsageSummary(days: number) {
  const response = await api.get<AiUsageSummary>("/api/v1/ai-usage/summary", { params: { days } });
  return response.data;
}
