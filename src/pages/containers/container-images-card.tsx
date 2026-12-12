import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { EmptyState } from "@/components/common/empty-state";
import { QueryError } from "@/components/common/query-error";
import { withApiDetail } from "@/lib/api-error";
import { formatDateTime, formatNumber, formatRelative } from "@/lib/format";
import { badge, btn, card, cardHeader, cardTitle, table, tone } from "@/lib/ui";
import { cn } from "@/lib/utils";
import { listContainerImages, removeContainerImage } from "@/services/api/containers";
import { toast } from "@/store/toast-store";
import type { ContainerImage } from "@/types/container";

/**
 * Imagens prontas: cada versão (commit) de robô que o servidor já montou. É por elas que a execução seguinte começa em
 * 1 a 2 segundos. Ocupam disco; aqui se vê quanto e se apagam as antigas (nunca a que um container está usando).
 */
export function ContainerImagesCard() {
  const queryClient = useQueryClient();
  const [target, setTarget] = useState<ContainerImage | null>(null);
  const query = useQuery({
    queryKey: ["container-images"],
    queryFn: listContainerImages,
    refetchInterval: 30_000,
  });

  const remove = useMutation({
    mutationFn: (imageId: number) => removeContainerImage(imageId),
    onSuccess: async (result) => {
      toast.success(result.message);
      setTarget(null);
      await queryClient.invalidateQueries({ queryKey: ["container-images"] });
    },
    onError: (error) => {
      toast.error(withApiDetail("Não foi possível pedir a remoção da imagem.", error));
      setTarget(null);
    },
  });

  const items = query.data?.items ?? [];

  return (
    <section className={card}>
      <div className={cardHeader}>
        <h2 className={cardTitle}>Imagens prontas</h2>
        {query.data && items.length > 0 && (
          <span className="text-xs text-slate-500">
            {items.length} {items.length === 1 ? "imagem" : "imagens"} · {formatNumber(query.data.total_size_mb, 0)} MB no disco
          </span>
        )}
      </div>

      {query.isError ? (
        <div className="p-5">
          <QueryError error={query.error} what="as imagens prontas" onRetry={() => query.refetch()} retrying={query.isFetching} />
        </div>
      ) : items.length === 0 && !query.isLoading ? (
        <EmptyState
          compact
          title="Nenhuma imagem pronta"
          description="A imagem de um robô é montada na primeira execução da versão e fica guardada para as próximas."
        />
      ) : (
        <div className={table.wrap}>
          <table className={table.table}>
            <thead className={table.thead}>
              <tr>
                <th className={table.th}>Robô</th>
                <th className={table.th}>Versão (commit)</th>
                <th className={table.th}>Servidor</th>
                <th className={table.th}>Tamanho</th>
                <th className={table.th}>Montada</th>
                <th className={table.th}>Último uso</th>
                <th className={table.th}>Estado</th>
                <th className={table.thRight}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className={table.tr}>
                  <td className={table.tdStrong}>
                    {item.bot_name ?? (item.bot_id ? `Robô #${item.bot_id}` : "—")}
                    <p className="max-w-[240px] truncate text-xs font-normal text-slate-500" title={item.tag}>
                      {item.tag}
                    </p>
                  </td>
                  <td className={table.tdMuted}>{item.commit_hash ?? "—"}</td>
                  <td className={table.tdMuted}>{item.runner_name ?? `#${item.runner_id}`}</td>
                  <td className={table.tdMuted}>{item.size_mb != null ? `${formatNumber(item.size_mb, 0)} MB` : "—"}</td>
                  <td className={table.tdMuted} title={formatDateTime(item.built_at)}>
                    {item.built_at ? formatRelative(item.built_at) : "—"}
                  </td>
                  <td className={table.tdMuted} title={formatDateTime(item.last_used_at)}>
                    {item.last_used_at ? formatRelative(item.last_used_at) : "—"}
                  </td>
                  <td className={table.td}>
                    {item.remove_requested ? (
                      <span className={cn(badge, tone.warning, "whitespace-nowrap")}>Removendo…</span>
                    ) : item.in_use ? (
                      <span className={cn(badge, tone.success, "whitespace-nowrap")}>Em uso</span>
                    ) : (
                      <span className={cn(badge, tone.neutral, "whitespace-nowrap")}>Pronta</span>
                    )}
                  </td>
                  <td className={table.tdRight}>
                    {!item.in_use && !item.remove_requested ? (
                      <button type="button" className={cn(btn.secondary, btn.sm)} onClick={() => setTarget(item)}>
                        <Trash2 className="h-3.5 w-3.5" />
                        Remover
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={target !== null}
        title="Remover imagem"
        description={
          target
            ? `Apaga a imagem ${target.tag} do servidor ${target.runner_name ?? ""}. Na próxima execução dessa versão ela é montada de novo (leva cerca de 1 minuto).`
            : undefined
        }
        confirmLabel="Remover imagem"
        tone="warning"
        isPending={remove.isPending}
        onConfirm={() => target && remove.mutate(target.id)}
        onCancel={() => {
          if (!remove.isPending) setTarget(null);
        }}
      />
    </section>
  );
}
