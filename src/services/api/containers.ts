import { api } from "./client";
import type {
  ContainerImageList,
  ContainerImageRemoveResult,
  ContainerList,
  ContainerScope,
  ContainerStopResult,
} from "@/types/container";

export async function listContainers(scope: ContainerScope = "active", limit = 100) {
  const response = await api.get<ContainerList>("/api/v1/containers/", { params: { scope, limit } });
  return response.data;
}

export async function stopContainer(containerId: number) {
  const response = await api.post<ContainerStopResult>(`/api/v1/containers/${containerId}/stop`);
  return response.data;
}

/** Último quadro (tela) do robô deste container, como endereço local do navegador (a rota exige login). */
export async function getContainerScreenBlobUrl(containerId: number) {
  const response = await api.get<Blob>(`/api/v1/containers/${containerId}/screen`, {
    responseType: "blob",
    headers: { Accept: "image/jpeg,image/png,image/*" },
  });
  return URL.createObjectURL(response.data);
}

export async function listContainerImages() {
  const response = await api.get<ContainerImageList>("/api/v1/containers/images");
  return response.data;
}

export async function removeContainerImage(imageId: number) {
  const response = await api.delete<ContainerImageRemoveResult>(`/api/v1/containers/images/${imageId}`);
  return response.data;
}
