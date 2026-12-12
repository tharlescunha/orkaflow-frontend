import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Container, Plus } from "lucide-react";
import { useSearchParams } from "react-router-dom";

import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { QueryError } from "@/components/common/query-error";
import { RefreshIndicator } from "@/components/common/refresh-indicator";
import { TableSkeleton } from "@/components/common/skeleton";
import { withApiDetail } from "@/lib/api-error";
import { formatNumber } from "@/lib/format";
import { badge, btn, card, input, tone } from "@/lib/ui";
import { cn } from "@/lib/utils";
import { listContainers, listContainerImages } from "@/services/api/containers";
import { createCredentialPool, listCredentialPools } from "@/services/api/credential-pools";
import { listRepositories } from "@/services/api/repositories";
import { toast } from "@/store/toast-store";

import { ContainerImagesCard } from "./container-images-card";
import { ContainersLive } from "./containers-live";
import { PoolCard } from "./pool-card";

type Tab = "live" | "images" | "pools";
const TABS: { id: Tab; label: string; param: string }[] = [
  { id: "live", label: "Ao vivo", param: "ao-vivo" },
  { id: "images", label: "Imagens", param: "imagens" },
  { id: "pools", label: "Usuários (pools)", param: "usuarios" },
];

/**
 * Aba Containers, dividida em três: "Ao vivo" (telas e lista dos containers), "Imagens" (imagens prontas por robô) e
 * "Usuários" (pools de usuários de serviço). Em container não existe "máquina com usuário fixo": o robô pede um
 * usuário livre do sistema e o Regente entrega um.
 */
export function ContainersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = TABS.find((item) => item.param === searchParams.get("aba"))?.id ?? "live";

  const liveQuery = useQuery({
    queryKey: ["containers", "active"],
    queryFn: () => listContainers("active"),
    refetchInterval: 10_000,
  });
  const imagesQuery = useQuery({ queryKey: ["container-images"], queryFn: listContainerImages, refetchInterval: 30_000 });
  const poolsQuery = useQuery({ queryKey: ["credential-pools"], queryFn: listCredentialPools, refetchInterval: 15_000 });

  const summary = liveQuery.data?.summary;
  const pools = poolsQuery.data ?? [];
  const freeUsers = pools.reduce((sum, pool) => sum + pool.counts.free, 0);
  const imageCount = imagesQuery.data?.items.length ?? 0;

  function selectTab(next: Tab) {
    const param = TABS.find((item) => item.id === next)?.param ?? "ao-vivo";
    setSearchParams(next === "live" ? {} : { aba: param }, { replace: true });
  }

  return (
    <div className="space-y-5">
      <section className={card}>
        <PageHeader
          title="Containers"
          description="Os robôs que rodam em container: o que está rodando agora, as imagens prontas e os usuários de serviço que eles usam."
          actions={
            <RefreshIndicator
              updatedAt={liveQuery.dataUpdatedAt}
              isFetching={liveQuery.isFetching}
              onRefresh={() => {
                void liveQuery.refetch();
                void imagesQuery.refetch();
                void poolsQuery.refetch();
              }}
              intervalMs={10_000}
            />
          }
        />

        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-5 py-3">
          <span className={cn(badge, tone.success)}>{summary?.running ?? 0} rodando</span>
          {(summary?.stopping ?? 0) > 0 && <span className={cn(badge, tone.warning)}>{summary?.stopping} parando</span>}
          {(summary?.no_signal ?? 0) > 0 && <span className={cn(badge, tone.warning)}>{summary?.no_signal} sem sinal</span>}
          {(summary?.orphan ?? 0) > 0 && <span className={cn(badge, tone.danger)}>{summary?.orphan} órfão{summary?.orphan === 1 ? "" : "s"}</span>}
          <span className={cn(badge, tone.neutral)}>
            {imageCount} imagen{imageCount === 1 ? "" : "s"} · {formatNumber(imagesQuery.data?.total_size_mb ?? 0, 0)} MB
          </span>
          <span className={cn(badge, tone.neutral)}>
            {freeUsers} usuário{freeUsers === 1 ? "" : "s"} livre{freeUsers === 1 ? "" : "s"}
          </span>
        </div>

        <nav className="flex gap-1 px-3" aria-label="Seções de containers">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => selectTab(item.id)}
              aria-current={tab === item.id ? "page" : undefined}
              className={cn(
                "-mb-px border-b-2 px-3 py-2.5 text-sm font-medium transition",
                tab === item.id ? "border-blue-600 text-blue-700" : "border-transparent text-slate-500 hover:text-slate-800"
              )}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </section>

      {tab === "live" && <ContainersLive />}
      {tab === "images" && <ContainerImagesCard />}
      {tab === "pools" && <PoolsTab />}
    </div>
  );
}

/** Pools de credenciais: criar e abrir cada um (recolhidos numa linha só até serem abertos). */
function PoolsTab() {
  const queryClient = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [system, setSystem] = useState("");
  const [repositoryId, setRepositoryId] = useState("");

  const poolsQuery = useQuery({ queryKey: ["credential-pools"], queryFn: listCredentialPools, refetchInterval: 15_000 });
  const repositoriesQuery = useQuery({ queryKey: ["repositories-options"], queryFn: () => listRepositories({ active: true }) });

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
    <div className="space-y-3">
      <section className={card}>
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <p className="max-w-2xl text-sm text-slate-600">
            Cada robô em container recebe um usuário livre do sistema e o devolve quando o container é destruído. Abra um pool para ver quem
            está com quem e fazer a manutenção.
          </p>
          <button type="button" className={btn.primary} onClick={() => setCreating((value) => !value)}>
            <Plus className="h-4 w-4" />
            Novo pool
          </button>
        </div>

        {creating && (
          <form
            className="flex flex-wrap items-end gap-3 border-t border-slate-100 px-5 py-4"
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
        pools.map((pool) => <PoolCard key={pool.id} pool={pool} repositoryName={repositoryMap.get(pool.repository_id)} />)
      )}
    </div>
  );
}
