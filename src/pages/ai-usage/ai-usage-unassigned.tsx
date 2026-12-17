import { useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Info } from "lucide-react";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { getApiErrorMessage } from "@/lib/api-error";
import { formatDateTime } from "@/lib/format";
import { badge, btn, card, cardHeader, cardTitle, filterChip, input as inputClass, table, tone } from "@/lib/ui";
import { cn } from "@/lib/utils";
import { toast } from "@/store/toast-store";
import { assignAiUsageProject, getAiUsageUnassigned, type AiUsageFilter } from "@/services/api/ai-usage";

const PAGE_SIZE = 25;

function tokens(value: number) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toLocaleString("pt-BR", { maximumFractionDigits: value >= 10_000_000 ? 0 : 1 })} mi`;
  if (value >= 1_000) return `${Math.round(value / 1_000).toLocaleString("pt-BR")} mil`;
  return value.toLocaleString("pt-BR");
}
function nameOf(email: string) {
  return email.includes("@") ? email.split("@")[0] : email;
}

/**
 * Sessões do Claude Code sem repositório Git (pasta sem Git ou sem remoto). A telemetria não manda o caminho da pasta,
 * então o projeto é ligado à mão: o Regente grava o nome nas linhas dessas sessões. Sessões com Git nunca são alteradas.
 * O pai usa `key` com o filtro, então a seleção e a página zeram quando o período ou a pessoa mudam.
 */
export function UnassignedSessionsSection({ filter }: { filter: AiUsageFilter }) {
  const queryClient = useQueryClient();
  const [offset, setOffset] = useState(0);
  const [includeAssigned, setIncludeAssigned] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [project, setProject] = useState("");
  const [confirming, setConfirming] = useState(false);

  const query = useQuery({
    queryKey: ["ai-usage-unassigned", filter, offset, includeAssigned],
    queryFn: () => getAiUsageUnassigned(filter, { offset, limit: PAGE_SIZE, include_assigned: includeAssigned }),
    placeholderData: keepPreviousData,
  });
  const data = query.data;

  const mutation = useMutation({
    mutationFn: () => assignAiUsageProject([...selected], project.trim() || null),
    onSuccess: async (result) => {
      toast.success(
        result.repo_name
          ? `${result.sessions} sessão(ões) ligada(s) a "${result.repo_name}" (${result.rows_total.toLocaleString("pt-BR")} linhas).`
          : `Nome do projeto limpo em ${result.sessions} sessão(ões).`,
      );
      setConfirming(false);
      setSelected(new Set());
      await queryClient.invalidateQueries({ queryKey: ["ai-usage-unassigned"] });
      await queryClient.invalidateQueries({ queryKey: ["ai-usage-summary"] });
    },
    onError: (error) => {
      setConfirming(false);
      toast.error(getApiErrorMessage(error, "Não foi possível ligar as sessões ao projeto."));
    },
  });

  // Sem nenhuma sessão nessa situação (e sem o filtro "também as já atribuídas"), a seção nem aparece.
  if (!data || (data.total === 0 && !includeAssigned && offset === 0)) return null;

  const rows = data.sessions;
  const allOnPage = rows.length > 0 && rows.every((row) => selected.has(row.session_id));
  const chosen = rows.filter((row) => selected.has(row.session_id));
  const chosenCalls = chosen.reduce((sum, row) => sum + row.calls, 0);
  const chosenTokens = chosen.reduce((sum, row) => sum + row.tokens, 0);

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  function togglePage() {
    setSelected((current) => {
      const next = new Set(current);
      for (const row of rows) {
        if (allOnPage) next.delete(row.session_id);
        else next.add(row.session_id);
      }
      return next;
    });
  }

  const from = rows.length === 0 ? 0 : offset + 1;
  const to = offset + rows.length;
  const clearing = project.trim() === "";

  return (
    <section className={card}>
      <div className={cn(cardHeader, "flex-wrap")}>
        <h2 className={cardTitle}>Sessões sem projeto</h2>
        <div className="text-xs text-slate-500">
          {data.total.toLocaleString("pt-BR")} sessão(ões) · {tokens(data.tokens_total)} tokens
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3 border-b border-slate-100 px-5 py-3">
        <label className="flex min-w-[16rem] flex-1 flex-col gap-1.5">
          <span className="text-xs font-medium uppercase tracking-wide text-slate-500">Projeto</span>
          <input
            className={inputClass}
            list="ai-usage-known-projects"
            value={project}
            maxLength={200}
            placeholder="Escolha um projeto ou digite um nome novo"
            onChange={(event) => setProject(event.target.value)}
          />
          <datalist id="ai-usage-known-projects">
            {data.known_projects.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </label>
        <button type="button" className={btn.primary} disabled={selected.size === 0 || mutation.isPending} onClick={() => setConfirming(true)}>
          {clearing ? "Limpar projeto" : "Atribuir"} ({selected.size})
        </button>
        <button
          type="button"
          aria-pressed={includeAssigned}
          className={filterChip(includeAssigned)}
          onClick={() => {
            setIncludeAssigned((value) => !value);
            setOffset(0);
          }}
        >
          Mostrar também as já atribuídas
        </button>
      </div>

      <div className={table.wrap}>
        <table className={table.table}>
          <thead className={table.thead}>
            <tr>
              <th className={table.th}>
                <input type="checkbox" aria-label="Marcar a página" checked={allOnPage} onChange={togglePage} />
              </th>
              <th className={table.th}>Pessoa</th>
              <th className={table.th}>Início</th>
              <th className={table.th}>Último uso</th>
              <th className={table.thRight}>Chamadas</th>
              <th className={table.thRight}>Tokens</th>
              <th className={table.th}>Modelo</th>
              <th className={table.th}>Aplicativo</th>
              <th className={table.th}>Projeto</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.session_id} className={table.tr}>
                <td className={table.td}>
                  <input
                    type="checkbox"
                    aria-label={`Marcar a sessão ${row.session_id.slice(0, 8)}`}
                    checked={selected.has(row.session_id)}
                    onChange={() => toggle(row.session_id)}
                  />
                </td>
                <td className={table.tdStrong} title={row.email}>
                  {nameOf(row.email)}
                </td>
                <td className={table.td}>{formatDateTime(row.first_at)}</td>
                <td className={table.td}>{formatDateTime(row.last_at)}</td>
                <td className={cn(table.td, "text-right")}>{row.calls.toLocaleString("pt-BR")}</td>
                <td className={cn(table.td, "text-right")}>{tokens(row.tokens)}</td>
                <td className={table.td}>{row.model ? row.model.replace("claude-", "") : "–"}</td>
                <td className={table.td}>{row.entrypoint ?? "–"}</td>
                <td className={table.td}>
                  {row.repo_name ? <span className={cn(badge, tone.neutral)}>{row.repo_name}</span> : <span className="text-xs text-slate-400">sem projeto</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {(data.total > PAGE_SIZE || offset > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
          <span>
            Mostrando {from}–{to} de {data.total.toLocaleString("pt-BR")}, das mais recentes para as mais antigas.
          </span>
          <span className="flex gap-1.5">
            <button type="button" className={filterChip(false)} disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}>
              Anterior
            </button>
            <button type="button" className={filterChip(false)} disabled={to >= data.total} onClick={() => setOffset(offset + PAGE_SIZE)}>
              Próxima
            </button>
          </span>
        </div>
      )}

      <p className="flex items-start gap-2 border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        São sessões de pasta sem Git ou sem remoto: a telemetria não envia o caminho da pasta, então o projeto é escolhido aqui. Sessões que vieram de um
        repositório Git nunca são alteradas. Sessões novas de pasta sem Git chegam sem projeto e precisam ser ligadas de novo. Deixar o campo vazio limpa o nome.
      </p>

      <ConfirmDialog
        open={confirming}
        title={clearing ? "Limpar o projeto das sessões?" : `Ligar as sessões ao projeto "${project.trim()}"?`}
        description={`${selected.size} sessão(ões) marcada(s)${chosen.length > 0 ? `, ${chosenCalls.toLocaleString("pt-BR")} chamadas e ${tokens(chosenTokens)} tokens nesta página` : ""}. Só linhas sem repositório Git são alteradas, e dá para trocar ou limpar depois.`}
        confirmLabel={clearing ? "Limpar" : "Atribuir"}
        isPending={mutation.isPending}
        onConfirm={() => mutation.mutate()}
        onCancel={() => setConfirming(false)}
      />
    </section>
  );
}
