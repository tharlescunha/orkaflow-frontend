import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { HardDrive, KeyRound, Loader2 } from "lucide-react";
import { getRunnerHealthInfos, getTokenRotation, requestTokenRotation } from "@/services/api/ops";
import { withApiDetail } from "@/lib/api-error";
import { EMPTY, formatDateTime } from "@/lib/format";
import { badge, btn, card, cardBody, cardHeader, cardTitle, tone } from "@/lib/ui";
import { toast } from "@/store/toast-store";

const FLAG_LABELS: Record<string, string> = {
  caixa_de_saida: "Caixa de saída do fim de task",
};

function flagLabel(flag: string) {
  if (flag.startsWith("fim_pendente_")) return `${flag.replace("fim_pendente_", "")} fim(ns) de task aguardando reenvio`;
  return FLAG_LABELS[flag] ?? flag;
}

// "Saúde da máquina": o que o worker informa no sinal (disco, recursos ligados, início) e a troca do token da máquina.
export function RunnerHealthCard({ runnerId }: { runnerId: number }) {
  const queryClient = useQueryClient();
  const [confirmRotate, setConfirmRotate] = useState(false);
  const healthQuery = useQuery({
    queryKey: ["ops", "runner-health"],
    queryFn: getRunnerHealthInfos,
    retry: false,
    staleTime: 30_000,
  });
  const rotationQuery = useQuery({
    queryKey: ["runner", runnerId, "token-rotation"],
    queryFn: () => getTokenRotation(runnerId),
    retry: false,
    staleTime: 30_000,
  });

  const rotateMutation = useMutation({
    mutationFn: () => requestTokenRotation(runnerId),
    onSuccess: async () => {
      setConfirmRotate(false);
      toast.success("Troca do token pedida. O worker troca sozinho no próximo sinal e reinicia.");
      await queryClient.invalidateQueries({ queryKey: ["runner", runnerId, "token-rotation"] });
    },
    onError: (error) => {
      setConfirmRotate(false);
      toast.error(withApiDetail("Não foi possível pedir a troca do token.", error));
    },
  });

  const info = healthQuery.data?.find((item) => item.runner_id === runnerId);
  // Backend antigo (404) ou sem permissão: o cartão simplesmente não aparece.
  if (healthQuery.isError && !rotationQuery.data) return null;

  const rotation = rotationQuery.data;

  return (
    <section className={card}>
      <div className={cardHeader}>
        <h2 className={cardTitle}>Saúde da máquina</h2>
        {rotation && (
          <button
            type="button"
            className={btn.secondary}
            disabled={rotateMutation.isPending || rotation.pending}
            onClick={() => setConfirmRotate(true)}
            title="Gera um token novo para esta máquina; o antigo expira em 15 min depois do uso do novo"
          >
            {rotateMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
            {rotation.pending ? "Troca pedida" : "Trocar token da máquina"}
          </button>
        )}
      </div>
      <div className={cardBody}>
        {healthQuery.isLoading ? (
          <p className="text-sm text-slate-500">Carregando...</p>
        ) : !info ? (
          <p className="text-sm text-slate-500">
            Esta máquina ainda não informou disco e recursos. Aparece depois que o worker atualizado enviar o próximo sinal.
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <HardDrive className="h-3.5 w-3.5" /> Disco livre
              </div>
              <div className="mt-1 text-lg font-semibold text-slate-900">
                {info.disk_free_gb != null ? `${info.disk_free_gb} GB` : EMPTY}
                {info.disk_free_pct != null && <span className="ml-2 text-sm font-normal text-slate-500">({info.disk_free_pct}% de {info.disk_total_gb} GB)</span>}
              </div>
              {info.disk_low && <span className={`${badge} ${tone.danger} mt-1`}>Pouco espaço: abra espaço antes que as tasks falhem</span>}
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Worker iniciado em</div>
              <div className="mt-1 text-sm text-slate-900">{info.worker_started_at ? formatDateTime(info.worker_started_at) : EMPTY}</div>
              <div className="mt-1 text-xs text-slate-500">Informado em {formatDateTime(info.reported_at)}</div>
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Recursos opcionais ligados</div>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {info.optional_flags.length === 0 ? (
                  <span className="text-sm text-slate-500">Nenhum</span>
                ) : (
                  info.optional_flags.map((flag) => (
                    <span key={flag} className={`${badge} ${tone.neutral}`}>
                      {flagLabel(flag)}
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
        <ConfirmDialog
          open={confirmRotate}
          tone="warning"
          title="Trocar o token desta máquina?"
          description="O worker troca o token sozinho no próximo sinal e reinicia quando estiver ocioso. O token antigo expira 15 minutos depois do uso do novo."
          confirmLabel="Pedir a troca"
          isPending={rotateMutation.isPending}
          onConfirm={() => rotateMutation.mutate()}
          onCancel={() => setConfirmRotate(false)}
        />
        {rotation?.pending && <p className="mt-3 text-xs text-slate-500">Troca pedida em {formatDateTime(rotation.requested_at)}; aguardando o worker.</p>}
      </div>
    </section>
  );
}
