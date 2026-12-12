import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Container, Plus } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { QueryError } from "@/components/common/query-error";
import { RefreshIndicator } from "@/components/common/refresh-indicator";
import { TableSkeleton } from "@/components/common/skeleton";
import { withApiDetail } from "@/lib/api-error";
import { btn, card, input } from "@/lib/ui";
import { cn } from "@/lib/utils";
import { createCredentialPool, listCredentialPools } from "@/services/api/credential-pools";
import { listRepositories } from "@/services/api/repositories";
import { toast } from "@/store/toast-store";

import { ContainerImagesCard } from "./container-images-card";
import { ContainerScreensCard } from "./container-screens-card";
import { PoolCard } from "./pool-card";
import { RunningContainersCard } from "./running-containers-card";

/**
 * Aba Containers. Primeira entrega: os usuários de serviço dos robôs em container. Em container não existe "máquina
 * com usuário fixo": o robô pede um usuário livre do sistema e o Regente entrega um. Aqui se vê quem está com quem e
 * desde quando, e se faz a manutenção (adicionar, tirar do sorteio, liberar manualmente).
 */
export function ContainersPage() {
  const queryClient = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [system, setSystem] = useState("");
  const [repositoryId, setRepositoryId] = useState("");

  const poolsQuery = useQuery({
    queryKey: ["credential-pools"],
    queryFn: listCredentialPools,
    refetchInterval: 15_000,
  });

  const repositoriesQuery = useQuery({
    queryKey: ["repositories-options"],
    queryFn: () => listRepositories({ active: true }),
  });

  const repositoryMap = useMemo(
    () => new Map((repositoriesQuery.data ?? []).map((repository) => [repository.id, repository.name])),
    [repositoriesQuery.data]
  );

  const createPool = useMutation({
    mutationFn: () => createCredentialPool({ name: name.trim(), system: system.trim(), repository_id: Number(repositoryId) }),
    onSuccess: async () => {
      toast.success("Pool criado. Abra-o para adicionar os usuários.");
      setName("");
      setSystem("");
      setRepositoryId("");
      setCreating(false);
      await queryClient.invalidateQueries({ queryKey: ["credential-pools"] });
    },
    onError: (error) => toast.error(withApiDetail("Não foi possível criar o pool.", error)),
  });

  const pools = poolsQuery.data ?? [];
  const canCreate = name.trim() !== "" && system.trim() !== "" && repositoryId !== "";

  return (
    <div className="space-y-5">
      <section className={card}>
        <PageHeader
          title="Containers"
          description="Usuários de serviço que os robôs em container usam. Cada robô recebe um usuário livre do sistema e o devolve quando o container é destruído."
          actions={
            <>
              <RefreshIndicator
                updatedAt={poolsQuery.dataUpdatedAt}
                isFetching={poolsQuery.isFetching}
                onRefresh={() => poolsQuery.refetch()}
                intervalMs={15_000}
              />
              <button type="button" className={btn.primary} onClick={() => setCreating((value) => !value)}>
                <Plus className="h-4 w-4" />
                Novo pool
              </button>
            </>
          }
        />

        {creating && (
          <form
            className="flex flex-wrap items-end gap-3 border-b border-slate-100 px-5 py-4"
            onSubmit={(event) => {
              event.preventDefault();
              if (canCreate) createPool.mutate();
            }}
          >
            <label className="min-w-[200px] flex-1 text-sm font-medium text-slate-700">
              Nome do pool
              <input className={cn(input, "mt-1.5")} value={name} maxLength={150} onChange={(e) => setName(e.target.value)} placeholder="ex.: sap-fiori" />
            </label>
            <label className="min-w-[200px] flex-1 text-sm font-medium text-slate-700">
              Sistema
              <input className={cn(input, "mt-1.5")} value={system} maxLength={100} onChange={(e) => setSystem(e.target.value)} placeholder="ex.: SAP Fiori" />
            </label>
            <label className="min-w-[200px] flex-1 text-sm font-medium text-slate-700">
              Repositório
              <select className={cn(input, "mt-1.5")} value={repositoryId} onChange={(e) => setRepositoryId(e.target.value)}>
                <option value="">Escolha</option>
                {(repositoriesQuery.data ?? []).map((repository) => (
                  <option key={repository.id} value={repository.id}>
                    {repository.name}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className={btn.primary} disabled={!canCreate || createPool.isPending}>
              Criar pool
            </button>
          </form>
        )}
      </section>

      <ContainerScreensCard />

      <RunningContainersCard />

      <ContainerImagesCard />

      {poolsQuery.isError ? (
        <section className={card}>
          <div className="p-5">
            <QueryError error={poolsQuery.error} what="os pools de credenciais" onRetry={() => poolsQuery.refetch()} retrying={poolsQuery.isFetching} />
          </div>
        </section>
      ) : poolsQuery.isLoading ? (
        <section className={card}>
          <TableSkeleton rows={3} columns={4} />
        </section>
      ) : pools.length === 0 ? (
        <section className={card}>
          <EmptyState
            icon={Container}
            title="Nenhum pool de credenciais"
            description="Crie um pool por sistema (ex.: SAP Fiori) e adicione os usuários de serviço que os robôs em container podem usar."
          />
        </section>
      ) : (
        <div className="space-y-3">
          {pools.map((pool) => (
            <PoolCard key={pool.id} pool={pool} repositoryName={repositoryMap.get(pool.repository_id)} />
          ))}
        </div>
      )}
    </div>
  );
}
