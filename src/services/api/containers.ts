import { api } from "./client";
import type { ContainerList, ContainerScope, ContainerStopResult } from "@/types/container";

export async function listContainers(scope: ContainerScope = "active", limit = 100) {
  const response = await api.get<ContainerList>("/api/v1/containers/", { params: { scope, limit } });
  return response.data;
}

export async function stopContainer(containerId: number) {
  const response = await api.post<ContainerStopResult>(`/api/v1/containers/${containerId}/stop`);
  return response.data;
}
