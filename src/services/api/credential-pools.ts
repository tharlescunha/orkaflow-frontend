import { api } from "./client";
import type {
  CreateCredentialPoolPayload,
  CredentialPoolDetail,
  CredentialPoolRead,
  CredentialReleaseResult,
  UpdateCredentialPoolPayload,
} from "@/types/credential-pool";

const BASE = "/api/v1/credential-pools";

export async function listCredentialPools() {
  const response = await api.get<CredentialPoolRead[]>(`${BASE}/`);
  return response.data;
}

export async function getCredentialPool(poolId: number) {
  const response = await api.get<CredentialPoolDetail>(`${BASE}/${poolId}`);
  return response.data;
}

export async function createCredentialPool(payload: CreateCredentialPoolPayload) {
  const response = await api.post<CredentialPoolRead>(`${BASE}/`, payload);
  return response.data;
}

export async function updateCredentialPool(poolId: number, payload: UpdateCredentialPoolPayload) {
  const response = await api.put<CredentialPoolRead>(`${BASE}/${poolId}`, payload);
  return response.data;
}

export async function setPoolMember(poolId: number, credentialId: number, priority: number) {
  const response = await api.put<CredentialPoolDetail>(`${BASE}/${poolId}/members/${credentialId}`, { priority });
  return response.data;
}

export async function removePoolMember(poolId: number, credentialId: number) {
  const response = await api.delete<CredentialPoolDetail>(`${BASE}/${poolId}/members/${credentialId}`);
  return response.data;
}

/** Liberação manual: só com o container comprovadamente parado. Fica na auditoria. */
export async function releasePoolCredential(poolId: number, credentialId: number) {
  const response = await api.post<CredentialReleaseResult>(`${BASE}/${poolId}/credentials/${credentialId}/release`);
  return response.data;
}
