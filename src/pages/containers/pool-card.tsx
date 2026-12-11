import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ChevronDown, ChevronRight, LockOpen, Plus, UserMinus } from "lucide-react";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { EmptyState } from "@/components/common/empty-state";
import { QueryError } from "@/components/common/query-error";
import { withApiDetail } from "@/lib/api-error";
import { formatDateTime, formatRelative } from "@/lib/format";
import { badge, btn, card, chip, input, table, tone } from "@/lib/ui";
import { cn } from "@/lib/utils";
import {
  getCredentialPool,
  releasePoolCredential,
  removePoolMember,
  setPoolMember,
  updateCredentialPool,
} from "@/services/api/credential-pools";
import { listCredentials } from "@/services/api/credentials";
import { toast } from "@/store/toast-store";
import type { CredentialPoolMember, CredentialPoolRead, PoolLeaseState } from "@/types/credential-pool";

const UNUSABLE = new Set(["invalida", "senha_incorreta", "senha_expirada", "usuario_bloqueado"]);

const STATE_LABEL: Record<PoolLeaseState, string> = { free: "Livre", active: "Em uso", releasing: "Liberando" };
const STATE_TONE: Record<PoolLeaseState, string> = {
  free: tone.success,
  active: tone.info,
  releasing: tone.warning,
};

function unavailableReason(member: CredentialPoolMember): string | null {
  if (!member.member_active) return "Fora do pool";
  if (!member.credential_active) return "Credencial inativa";
  if (UNUSABLE.has(member.credential_status)) return "Senha/usuário com problema";
  return null;
}

function leaseSeconds(seconds: number) {
  return seconds >= 3600 ? `${Math.round(seconds / 360) / 10} h` : `${Math.round(seconds / 60)} min`;
}

type Props = { pool: CredentialPoolRead; repositoryName?: string };

/** Um pool de usuários de serviço: quem está livre, quem está com qual task e as ações de manutenção. */
export function PoolCard({ pool, repositoryName }: Props) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [releaseTarget, setReleaseTarget] = useState<CredentialPoolMember | null>(null);
  const [newCredential, setNewCredential] = useState("");
  const [newPriority, setNewPriority] = useState("0");

  const detailQuery = useQuery({
    queryKey: ["credential-pool-detail", pool.id],
    queryFn: () => getCredentialPool(pool.id),
    enabled: open,
    refetchInterval: open ? 10_000 : false,
  });

  const credentialsQuery = useQuery({
    queryKey: ["credentials-of-repository", pool.repository_id],
    queryFn: () => listCredentials({ repository_id: pool.repository_id, active: true, limit: 500 }),
    enabled: open,
  });

  const members = useMemo(() => detailQuery.data?.members ?? [], [detailQuery.data]);
  const candidates = useMemo(() => {
    const inPool = new Set(members.filter((m) => m.member_active).map((m) => m.credential_id));
    return (credentialsQuery.data ?? []).filter((c) => !inPool.has(c.id));
  }, [members, credentialsQuery.data]);

  async function refreshAll() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["credential-pools"] }),
      queryClient.invalidateQueries({ queryKey: ["credential-pool-detail", pool.id] }),
    ]);
  }

  const toggleActive = useMutation({
    mutationFn: () => updateCredentialPool(pool.id, { active: !pool.active }),
    onSuccess: async () => {
      toast.success(pool.active ? "Pool desativado: não entrega mais usuário." : "Pool ativado.");
      await refreshAll();
    },
    onError: (error) => toast.error(withApiDetail("Não foi possível alterar o pool.", error)),
  });

  const addMember = useMutation({
    mutationFn: () => setPoolMember(pool.id, Number(newCredential), Number(newPriority) || 0),
    onSuccess: async () => {
      toast.success("Usuário adicionado ao pool.");
      setNewCredential("");
      setNewPriority("0");
      await refreshAll();
    },
    onError: (error) => toast.error(withApiDetail("Não foi possível adicionar o usuário.", error)),
  });

  const removeMember = useMutation({
    mutationFn: (credentialId: number) => removePoolMember(pool.id, credentialId),
    onSuccess: async () => {
      toast.success("Usuário tirado do sorteio. Uma posse em andamento continua até a task terminar.");
      await refreshAll();
    },
    onError: (error) => toast.error(withApiDetail("Não foi possível tirar o usuário do pool.", error)),
  });

  const release = useMutation({
    mutationFn: (credentialId: number) => releasePoolCredential(pool.id, credentialId),
    onSuccess: async (result) => {
      toast.success(result.released ? "Usuário liberado." : "O usuário já estava livre.");
      setReleaseTarget(null);
      await refreshAll();
    },
    onError: (error) => toast.error(withApiDetail("Não foi possível liberar o usuário.", error)),
  });

  const counts = pool.counts;

  return (
    <section className={cn(card, !pool.active && "opacity-80")}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex w-full flex-wrap items-center gap-3 px-5 py-4 text-left"
        aria-expanded={open}
      >
        {open ? <ChevronDown className="h-4 w-4 text-slate-400" /> : <ChevronRight className="h-4 w-4 text-slate-400" />}
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-semibold text-slate-900">{pool.name}</p>
          <p className="text-xs text-slate-500">
            Sistema: {pool.system}
            {repositoryName ? ` · Repositório: ${repositoryName}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className={cn(badge, tone.success)}>{counts.free} livre{counts.free === 1 ? "" : "s"}</span>
          <span className={cn(badge, tone.info)}>{counts.active} em uso</span>
          {counts.releasing > 0 && <span className={cn(badge, tone.warning)}>{counts.releasing} liberando</span>}
          {counts.unavailable > 0 && <span className={cn(badge, tone.neutral)}>{counts.unavailable} indisponível{counts.unavailable === 1 ? "" : "is"}</span>}
          {!pool.active && <span className={cn(badge, tone.danger)}>Pool desativado</span>}
        </div>
      </button>

      {open && (
        <div className="border-t border-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-xs text-slate-500">
            <span>
              Posse vale {leaseSeconds(pool.lease_ttl_seconds)} e é renovada enquanto a task roda. Depois que o fim vem do
              Regente, espera até {leaseSeconds(pool.release_grace_seconds)} pela confirmação do container destruído.
            </span>
            <button type="button" className={cn(btn.secondary, btn.sm)} disabled={toggleActive.isPending} onClick={() => toggleActive.mutate()}>
              {pool.active ? "Desativar pool" : "Ativar pool"}
            </button>
          </div>

          {detailQuery.isError ? (
            <div className="px-5 pb-5">
              <QueryError error={detailQuery.error} what="os usuários do pool" onRetry={() => detailQuery.refetch()} retrying={detailQuery.isFetching} />
            </div>
          ) : members.length === 0 && !detailQuery.isLoading ? (
            <EmptyState compact title="Nenhum usuário neste pool" description="Adicione abaixo as credenciais que os robôs em container podem usar." />
          ) : (
            <div className={table.wrap}>
              <table className={table.table}>
                <thead className={table.thead}>
                  <tr>
                    <th className={table.th}>Usuário</th>
                    <th className={table.th}>Estado</th>
                    <th className={table.th}>Com quem</th>
                    <th className={table.th}>Desde</th>
                    <th className={table.th}>Prioridade</th>
                    <th className={table.thRight}>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {members.map((member) => {
                    const blocked = unavailableReason(member);
                    return (
                      <tr key={member.credential_id} className={table.tr}>
                        <td className={table.tdStrong}>
                          <Link to={`/credentials/${member.credential_id}`} className="underline-offset-2 hover:underline">
                            {member.label}
                          </Link>
                          {blocked && <p className="text-xs font-normal text-amber-700">{blocked}</p>}
                        </td>
                        <td className={table.td}>
                          <span className={cn(badge, STATE_TONE[member.state], "whitespace-nowrap")}>{STATE_LABEL[member.state]}</span>
                        </td>
                        <td className={table.td}>
                          {member.task_id ? (
                            <Link to={`/tasks/${member.task_id}`} className="underline underline-offset-2">
                              task #{member.task_id}
                            </Link>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                          {member.runner_id ? <p className="text-xs text-slate-500">máquina #{member.runner_id}</p> : null}
                        </td>
                        <td className={cn(table.tdMuted, "whitespace-nowrap")} title={formatDateTime(member.since)}>
                          {member.since ? formatRelative(member.since) : "—"}
                        </td>
                        <td className={table.tdMuted}>{member.priority}</td>
                        <td className={table.tdRight}>
                          <div className="inline-flex gap-2">
                            {member.state !== "free" && (
                              <button type="button" className={cn(btn.secondary, btn.sm)} onClick={() => setReleaseTarget(member)}>
                                <LockOpen className="h-3.5 w-3.5" />
                                Liberar
                              </button>
                            )}
                            {member.member_active && (
                              <button
                                type="button"
                                className={cn(btn.ghost, btn.sm)}
                                disabled={removeMember.isPending}
                                title="Tirar do pool (sai do sorteio; uma posse em andamento continua até a task terminar)"
                                aria-label={`Tirar ${member.label} do pool`}
                                onClick={() => removeMember.mutate(member.credential_id)}
                              >
                                <UserMinus className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <form
            className="flex flex-wrap items-end gap-3 border-t border-slate-100 px-5 py-4"
            onSubmit={(event) => {
              event.preventDefault();
              if (newCredential) addMember.mutate();
            }}
          >
            <label className="min-w-[220px] flex-1 text-sm font-medium text-slate-700">
              Adicionar usuário
              <select className={cn(input, "mt-1.5")} value={newCredential} onChange={(e) => setNewCredential(e.target.value)}>
                <option value="">{credentialsQuery.isLoading ? "Carregando…" : "Escolha uma credencial do repositório"}</option>
                {candidates.map((credential) => (
                  <option key={credential.id} value={credential.id}>
                    {credential.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="w-28 text-sm font-medium text-slate-700">
              Prioridade
              <input className={cn(input, "mt-1.5")} type="number" min={-1000} max={1000} value={newPriority} onChange={(e) => setNewPriority(e.target.value)} />
            </label>
            <button type="submit" className={btn.primary} disabled={!newCredential || addMember.isPending}>
              <Plus className="h-4 w-4" />
              Adicionar
            </button>
            <span className={cn(chip, "ml-auto")}>Maior prioridade sai primeiro</span>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={releaseTarget !== null}
        title="Liberar usuário manualmente"
        description={
          releaseTarget
            ? `O usuário "${releaseTarget.label}" volta a ficar livre para a próxima task.\n\nFaça isso só se o container dele estiver comprovadamente parado: liberar um usuário que ainda está em uso deixa dois robôs com a mesma sessão no sistema de destino. A liberação fica na auditoria.`
            : undefined
        }
        confirmLabel="Liberar usuário"
        tone="warning"
        isPending={release.isPending}
        onConfirm={() => releaseTarget && release.mutate(releaseTarget.credential_id)}
        onCancel={() => {
          if (!release.isPending) setReleaseTarget(null);
        }}
      />
    </section>
  );
}
