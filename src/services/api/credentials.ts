import { api } from "./client";
import type {
  BlockedCredential,
  CredentialUnblockResult,
  CreateCredentialItemPayload,
  CreateCredentialPayload,
  CredentialFilters,
  CredentialItem,
  CredentialItemSecretRead,
  CredentialRead,
  CredentialWithItemsRead,
  UpdateCredentialItemPayload,
  UpdateCredentialPayload,
} from "@/types/credential";

export async function listCredentials(params: CredentialFilters = {}) {
  const response = await api.get<CredentialRead[]>("/api/v1/credentials/", {
    params,
  });

  return response.data;
}

/** Credenciais bloqueadas por senha errada/expirada ou usuário bloqueado. */
export async function listBlockedCredentials() {
  const response = await api.get<BlockedCredential[]>("/api/v1/credentials/blocked");
  return response.data;
}

/** Desbloqueio manual: volta a "não verificada" e reativa os agendamentos que a credencial pausou. */
export async function unblockCredential(credentialId: number) {
  const response = await api.post<CredentialUnblockResult>(`/api/v1/credentials/${credentialId}/unblock`);
  return response.data;
}

export async function getCredential(credentialId: number) {
  const response = await api.get<CredentialWithItemsRead>(
    `/api/v1/credentials/${credentialId}`
  );

  return response.data;
}

export async function createCredential(payload: CreateCredentialPayload) {
  const response = await api.post<CredentialRead>("/api/v1/credentials/", payload);
  return response.data;
}

export async function updateCredential(
  credentialId: number,
  payload: UpdateCredentialPayload
) {
  const response = await api.put<CredentialRead>(
    `/api/v1/credentials/${credentialId}`,
    payload
  );
  return response.data;
}

export async function deleteCredential(credentialId: number) {
  const response = await api.delete<CredentialRead>(
    `/api/v1/credentials/${credentialId}`
  );
  return response.data;
}

export async function listCredentialItems(
  credentialId: number,
  active?: boolean
) {
  const response = await api.get<CredentialItem[]>(
    `/api/v1/credentials/${credentialId}/items`,
    {
      params: active === undefined ? undefined : { active },
    }
  );

  return response.data;
}

export async function createCredentialItem(
  credentialId: number,
  payload: CreateCredentialItemPayload
) {
  const response = await api.post<CredentialItem>(
    `/api/v1/credentials/${credentialId}/items`,
    payload
  );

  return response.data;
}

export async function updateCredentialItem(
  credentialId: number,
  itemId: number,
  payload: UpdateCredentialItemPayload
) {
  const response = await api.put<CredentialItem>(
    `/api/v1/credentials/${credentialId}/items/${itemId}`,
    payload
  );

  return response.data;
}

export async function deleteCredentialItem(
  credentialId: number,
  itemId: number
) {
  const response = await api.delete<CredentialItem>(
    `/api/v1/credentials/${credentialId}/items/${itemId}`
  );

  return response.data;
}

export async function revealCredentialItemSecret(
  credentialId: number,
  itemId: number
) {
  const response = await api.get<CredentialItemSecretRead>(
    `/api/v1/credentials/${credentialId}/items/${itemId}/reveal`
  );

  return response.data;
}

export type CredentialExpiration = {
  credential_id: number;
  credential_label: string | null;
  expires_on: string;
  warn_days: number;
  days_left: number;
  status: "ok" | "vence_em_breve" | "vencida";
};

/** F2: vencimento cadastrado da senha das credenciais. */
export async function listCredentialExpirations() {
  const response = await api.get<CredentialExpiration[]>("/api/v1/credentials/expirations");
  return response.data;
}

export async function setCredentialExpiration(credentialId: number, payload: { expires_on: string; warn_days: number }) {
  const response = await api.put<CredentialExpiration>(`/api/v1/credentials/${credentialId}/expiration`, payload);
  return response.data;
}

export async function clearCredentialExpiration(credentialId: number) {
  const response = await api.delete(`/api/v1/credentials/${credentialId}/expiration`);
  return response.data;
}
