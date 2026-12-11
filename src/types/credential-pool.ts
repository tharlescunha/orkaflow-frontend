/** Pool de credenciais por sistema (modo container). Nenhum campo carrega segredo. */

export type PoolLeaseState = "free" | "active" | "releasing";

export type CredentialPoolCounts = {
  free: number;
  active: number;
  releasing: number;
  /** Membro ou credencial inativa, ou credencial com problema de senha/bloqueio. */
  unavailable: number;
};

export type CredentialPoolRead = {
  id: number;
  name: string;
  system: string;
  repository_id: number;
  active: boolean;
  lease_ttl_seconds: number;
  release_grace_seconds: number;
  counts: CredentialPoolCounts;
};

export type CredentialPoolMember = {
  credential_id: number;
  label: string;
  member_active: boolean;
  credential_active: boolean;
  credential_status: string;
  priority: number;
  state: PoolLeaseState;
  task_id?: number | null;
  runner_id?: number | null;
  since?: string | null;
  expires_at?: string | null;
};

export type CredentialPoolDetail = CredentialPoolRead & {
  members: CredentialPoolMember[];
};

export type CreateCredentialPoolPayload = {
  name: string;
  system: string;
  repository_id: number;
  lease_ttl_seconds?: number;
  release_grace_seconds?: number;
};

export type UpdateCredentialPoolPayload = {
  name?: string;
  system?: string;
  active?: boolean;
  lease_ttl_seconds?: number;
  release_grace_seconds?: number;
};

export type CredentialReleaseResult = { released: boolean };
