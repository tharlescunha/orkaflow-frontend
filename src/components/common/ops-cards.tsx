import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, ChevronUp, ShieldAlert } from "lucide-react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { getGroupedErrors, releaseProtection, type Protection } from "@/services/api/ops";
import { useOpsStatus } from "@/hooks/use-ops-status";
import { withApiDetail } from "@/lib/api-error";
import { formatDateTime } from "@/lib/format";
import { badge, btn, card, cardBody, cardHeader, cardTitle, select, tone } from "@/lib/ui";
import { toast } from "@/store/toast-store";

// Erros agrupados pela mesma falha: o que mais se repete aparece primeiro.
export function GroupedErrorsCard() {
  const [open, setOpen] = useState(false);
  const [days, setDays] = useState(7);
  const query = useQuery({
    queryKey: ["ops", "errors-grouped", days],
    queryFn: () => getGroupedErrors(days),
    enabled: open,
    retry: false,
    staleTime: 60_000,
  });

  return (
    <section className={`${card} mb-4`}>
      <div className={cardHeader}>
        <h2 className={cardTitle}>Erros agrupados por causa</h2>
        <button type="button" className={btn.secondary} onClick={() => setOpen((v) => !v)} aria-expanded={open}>
          {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          {open ? "Ocultar" : "Ver agrupados"}
        </button>
      </div>
      {open && (
        <div className={cardBody}>
          <label className="mb-3 flex items-center gap-2 text-sm text-slate-600">
            Período
            <select className={`${select} !h-9 !w-36`} value={days} onChange={(e) => setDays(Number(e.target.value))}>
              <option value={1}>Último dia</option>
              <option value={7}>7 dias</option>
              <option value={30}>30 dias</option>
            </select>
          </label>
          {query.isLoading && <p className="text-sm text-slate-500">Agrupando...</p>}
          {query.isError && <p className="text-sm text-slate-500">Não foi possível agrupar os erros agora. Tente de novo mais tarde.</p>}
          {query.data && query.data.groups.length === 0 && <p className="text-sm text-slate-500">Nenhum erro no período.</p>}
          {query.data && query.data.groups.length > 0 && (
            <ul className="divide-y divide-slate-100">
              {query.data.groups.map((group) => (
                <li key={group.signature} className="flex flex-wrap items-start gap-3 py-2">
                  <span className={`${badge} ${tone.danger} shrink-0`}>{group.count}×</span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-slate-900" title={group.sample}>
                      {group.signature}
                    </div>
                    <div className="text-xs text-slate-500">
                      {group.tasks} task{group.tasks === 1 ? "" : "s"}
                      {group.automations.length > 0 && ` · ${group.automations.join(", ")}`} · último em {formatDateTime(group.last_at)}
                    </div>
                  </div>
                  <Link to={`/tasks/${group.last_task_id}`} className="text-xs font-medium text-blue-600 hover:underline">
                    Ver o último
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {query.data?.truncated && <p className="mt-2 text-xs text-slate-500">Mostrando só os erros mais recentes do período.</p>}
        </div>
      )}
    </section>
  );
}

function protectionText(item: Protection) {
  const what =
    item.kind === "breaker"
      ? `Automação ${item.target_name} pausada pelo sistema (disjuntor): falhou várias vezes seguidas por problema técnico`
      : `Máquina ${item.target_name} em quarentena: falhou em várias execuções e saiu da fila por um tempo`;
  return item.state === "half" ? `${what}. Testando uma nova tentativa: a próxima task decide se volta ao normal` : what;
}

// Disjuntores e quarentenas que o sistema abriu sozinho; o administrador libera na hora.
export function ProtectionsCard() {
  const queryClient = useQueryClient();
  const query = useOpsStatus();
  const [releasing, setReleasing] = useState<Protection | null>(null);
  const release = useMutation({
    mutationFn: (item: Protection) => releaseProtection(item.kind, item.target_id),
    onSuccess: async () => {
      setReleasing(null);
      toast.success("Proteção liberada.");
      await queryClient.invalidateQueries({ queryKey: ["ops", "status"] });
    },
    onError: (error) => {
      setReleasing(null);
      toast.error(withApiDetail("Não foi possível liberar.", error));
    },
  });

  const items = query.data?.protections.open ?? [];
  if (items.length === 0) return null;

  return (
    <section className={`${card} mb-4 border-amber-200`}>
      <div className={cardHeader}>
        <h2 className={`${cardTitle} flex items-center gap-2`}>
          <ShieldAlert className="h-4 w-4 text-amber-600" /> Proteções automáticas abertas
        </h2>
      </div>
      <p className="px-5 pt-3 text-xs text-slate-500">
        O sistema bloqueou sozinho para não repetir falhas. Libere só depois de corrigir a causa.
      </p>
      <p className="px-5 pt-1 text-xs text-slate-500">
        <strong className="font-semibold text-slate-600">Disjuntor</strong>: pausa uma automação que falhou várias vezes seguidas, para ela não insistir no erro.{" "}
        <strong className="font-semibold text-slate-600">Quarentena</strong>: tira uma máquina da fila por um tempo quando muitas execuções falham nela.
      </p>
      <ul className="divide-y divide-slate-100 px-5 pb-3">
        {items.map((item) => (
          <li key={`${item.kind}:${item.target_id}`} className="flex flex-wrap items-center gap-3 py-2 text-sm">
            <div className="min-w-0 flex-1">
              <div className="font-medium text-slate-900">{protectionText(item)}</div>
              <div className="text-xs text-slate-500">
                {item.reason} · desde {formatDateTime(item.opened_at)}
              </div>
            </div>
            <button
              type="button"
              className={btn.secondary}
              disabled={release.isPending}
              onClick={() => setReleasing(item)}
            >
              Liberar
            </button>
          </li>
        ))}
      </ul>
      <ConfirmDialog
        open={releasing !== null}
        tone="warning"
        title="Liberar proteção?"
        description={
          releasing
            ? `${releasing.kind === "breaker" ? "A automação" : "A máquina"} ${releasing.target_name} volta a receber tasks agora.\nLibere só depois de corrigir a causa.`
            : undefined
        }
        confirmLabel="Liberar"
        isPending={release.isPending}
        onConfirm={() => releasing && release.mutate(releasing)}
        onCancel={() => setReleasing(null)}
      />
    </section>
  );
}
