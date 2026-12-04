import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, CircleAlert, Info, RefreshCw, Stethoscope } from "lucide-react";
import { useState } from "react";

import { QueryError } from "@/components/common/query-error";
import { formatDateTime } from "@/lib/format";
import { badge, btn, card, cardBody, cardHeader, cardTitle, tone } from "@/lib/ui";
import { cn } from "@/lib/utils";
import { getAutomationDiagnosis, type DiagnosisLevel } from "@/services/api/automations";

const LEVELS: Record<DiagnosisLevel, { label: string; icon: typeof Info; iconClass: string; badgeClass: string; box: string }> = {
  ok: { label: "Tudo certo", icon: CheckCircle2, iconClass: "text-emerald-600", badgeClass: tone.success, box: "border-emerald-200 bg-emerald-50" },
  info: { label: "Informação", icon: Info, iconClass: "text-sky-600", badgeClass: tone.info, box: "border-sky-200 bg-sky-50" },
  warn: { label: "Atenção", icon: AlertTriangle, iconClass: "text-amber-600", badgeClass: tone.warning, box: "border-amber-200 bg-amber-50" },
  fail: { label: "Impede de rodar", icon: CircleAlert, iconClass: "text-red-600", badgeClass: tone.danger, box: "border-red-200 bg-red-50" },
};

/**
 * "Por que não rodou?": responde com as mesmas perguntas que se faria à mão (máquina online, agendamento, fila, senha,
 * última execução). Só consulta quando a pessoa pede; não altera nada.
 */
export function AutomationDiagnosisCard({ automationId }: { automationId: number }) {
  const [requested, setRequested] = useState(false);

  const query = useQuery({
    queryKey: ["automation-diagnosis", automationId],
    queryFn: () => getAutomationDiagnosis(automationId),
    enabled: requested,
    staleTime: 0,
  });

  const data = query.data;
  const verdict = data ? LEVELS[data.verdict.level] : null;
  const VerdictIcon = verdict?.icon;

  return (
    <section className={card}>
      <div className={cn(cardHeader, "flex items-center justify-between gap-3")}>
        <h2 className={cardTitle}>Por que não rodou?</h2>
        {requested ? (
          <button type="button" className={btn.secondary} onClick={() => query.refetch()} disabled={query.isFetching}>
            <RefreshCw className={cn("h-4 w-4", query.isFetching && "animate-spin")} />
            Diagnosticar de novo
          </button>
        ) : (
          <button type="button" className={btn.primary} onClick={() => setRequested(true)}>
            <Stethoscope className="h-4 w-4" />
            Diagnosticar
          </button>
        )}
      </div>

      <div className={cardBody}>
        {!requested ? (
          <p className="text-sm text-slate-600">
            Confere a máquina, o agendamento, a fila, a senha e a última execução desta automação e diz o que está
            impedindo de rodar. Só consulta, não altera nada.
          </p>
        ) : query.isLoading ? (
          <p className="text-sm text-slate-500">Conferindo...</p>
        ) : query.isError || !data || !verdict || !VerdictIcon ? (
          <QueryError error={query.error} what="o diagnóstico" onRetry={() => query.refetch()} retrying={query.isFetching} />
        ) : (
          <div className="space-y-4">
            <div className={cn("flex items-start gap-3 rounded-lg border px-4 py-3", verdict.box)}>
              <VerdictIcon className={cn("mt-0.5 h-5 w-5 shrink-0", verdict.iconClass)} />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900">{data.verdict.title}</p>
                <p className="mt-0.5 break-words text-sm text-slate-700">{data.verdict.detail}</p>
              </div>
            </div>

            <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
              {data.checks.map((check) => {
                const level = LEVELS[check.status];
                const Icon = level.icon;
                return (
                  <li key={check.key} className="flex items-start gap-3 px-4 py-3">
                    <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", level.iconClass)} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-slate-900">{check.label}</span>
                        <span className={cn(badge, level.badgeClass)}>{level.label}</span>
                      </div>
                      <p className="mt-0.5 break-words text-sm text-slate-600">{check.detail}</p>
                    </div>
                  </li>
                );
              })}
            </ul>

            <p className="text-xs text-slate-400">Conferido em {formatDateTime(data.generated_at)}</p>
          </div>
        )}
      </div>
    </section>
  );
}
