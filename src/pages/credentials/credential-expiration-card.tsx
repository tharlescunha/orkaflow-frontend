import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarClock } from "lucide-react";

import { withApiDetail } from "@/lib/api-error";
import { badge, btn, input, tone } from "@/lib/ui";
import { cn } from "@/lib/utils";
import {
  clearCredentialExpiration,
  listCredentialExpirations,
  setCredentialExpiration,
  type CredentialExpiration,
} from "@/services/api/credentials";
import { toast } from "@/store/toast-store";

const STATUS_LABEL: Record<string, { text: string; className: string }> = {
  ok: { text: "Em dia", className: tone.success },
  vence_em_breve: { text: "Vence em breve", className: tone.warning },
  vencida: { text: "Vencida", className: tone.danger },
};

/** F2: data em que a senha vence. O aviso sai pelo evento "Credencial perto de vencer" (cadastre a regra em Eventos). */
export function CredentialExpirationCard({ credentialId }: { credentialId: number }) {
  const query = useQuery({ queryKey: ["credential-expirations"], queryFn: listCredentialExpirations });
  const current = (query.data ?? []).find((item) => item.credential_id === credentialId);
  if (query.isLoading) return <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500">Carregando o vencimento da senha...</p>;
  if (query.isError) {
    return (
      <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
        Não foi possível carregar o vencimento da senha. Recarregue a página antes de alterar.
      </p>
    );
  }
  // A chave recria o formulário quando o valor salvo muda (evita copiar prop para estado dentro de efeito).
  return <ExpirationForm key={`${current?.expires_on ?? "-"}|${current?.warn_days ?? 7}`} credentialId={credentialId} current={current} />;
}

function ExpirationForm({ credentialId, current }: { credentialId: number; current: CredentialExpiration | undefined }) {
  const queryClient = useQueryClient();
  const [date, setDate] = useState(current?.expires_on ?? "");
  const [warnDaysText, setWarnDaysText] = useState(String(current?.warn_days ?? 7));
  const warnDays = Math.min(90, Math.max(1, Number(warnDaysText) || 7));

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["credential-expirations"] });

  const save = useMutation({
    mutationFn: () => setCredentialExpiration(credentialId, { expires_on: date, warn_days: warnDays }),
    onSuccess: async () => {
      toast.success("Vencimento da senha salvo.");
      await refresh();
    },
    onError: (error) => toast.error(withApiDetail("Não foi possível salvar o vencimento.", error)),
  });

  const clear = useMutation({
    mutationFn: () => clearCredentialExpiration(credentialId),
    onSuccess: async () => {
      toast.success("Vencimento removido.");
      await refresh();
    },
    onError: (error) => toast.error(withApiDetail("Não foi possível remover o vencimento.", error)),
  });

  const status = current ? STATUS_LABEL[current.status] : null;

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <CalendarClock className="h-4 w-4 text-slate-500" />
        <p className="text-sm font-medium text-slate-900">Vencimento da senha</p>
        {status && current && (
          <span className={cn(badge, status.className)}>
            {current.days_left < 0
              ? `Vencida há ${-current.days_left} dia${current.days_left === -1 ? "" : "s"}`
              : current.days_left === 0
                ? "Vence hoje"
                : `${status.text} (${current.days_left} dia${current.days_left === 1 ? "" : "s"})`}
          </span>
        )}
      </div>
      <p className="mt-1 text-xs text-slate-500">
        Informe quando a senha vence (o SAP costuma pedir troca a cada 90 dias). Para receber o aviso, crie em Eventos uma regra
        "Credencial perto de vencer".
      </p>
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <label className="block text-xs font-medium text-slate-600">
          Vence em
          <input type="date" className={cn(input, "mt-1 w-44")} value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label className="block text-xs font-medium text-slate-600">
          Avisar com (dias)
          <input
            type="number"
            min={1}
            max={90}
            className={cn(input, "mt-1 w-28")}
            value={warnDaysText}
            onChange={(e) => setWarnDaysText(e.target.value)}
          />
        </label>
        <button type="button" className={btn.primary} disabled={!date || save.isPending} onClick={() => save.mutate()}>
          Salvar
        </button>
        {current && (
          <button type="button" className={btn.secondary} disabled={clear.isPending} onClick={() => clear.mutate()}>
            Remover
          </button>
        )}
      </div>
    </div>
  );
}
