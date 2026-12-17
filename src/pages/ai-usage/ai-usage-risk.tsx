import { Info } from "lucide-react";

import { formatDateTime } from "@/lib/format";
import { badge, card, cardHeader, cardTitle, table, tone } from "@/lib/ui";
import { cn } from "@/lib/utils";
import type { AiUsageLimitHit, AiUsageModelsOfPerson, AiUsageRisk } from "@/services/api/ai-usage";

function tokens(value: number) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toLocaleString("pt-BR", { maximumFractionDigits: value >= 10_000_000 ? 0 : 1 })} mi`;
  if (value >= 1_000) return `${Math.round(value / 1_000).toLocaleString("pt-BR")} mil`;
  return value.toLocaleString("pt-BR");
}
function nameOf(email: string) {
  return email.includes("@") ? email.split("@")[0] : email;
}

const LEVEL: Record<AiUsageRisk["level"], { label: string; tone: string; bar: string }> = {
  hit: { label: "Limite atingido", tone: tone.danger, bar: "#dc2626" },
  near: { label: "Perto do limite", tone: tone.danger, bar: "#ea580c" },
  watch: { label: "Atenção", tone: tone.warning, bar: "#d97706" },
  ok: { label: "Tranquilo", tone: tone.success, bar: "#059669" },
};

function Projection({ row }: { row: AiUsageRisk }) {
  const hours = row.projected_hours_to_limit;
  const rate = row.rate_per_hour_tokens ?? 0;
  if (hours == null) {
    return <span className="text-xs text-slate-400">{row.level === "hit" ? "Limite agora" : row.observed_ceiling_tokens == null ? "sem referência" : "parado"}</span>;
  }
  const color = hours < 1 ? tone.danger : hours < 3 ? tone.warning : tone.neutral;
  const text = hours < 1 ? `~${Math.max(1, Math.round(hours * 60))} min` : `~${hours.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} h`;
  return (
    <span className={cn(badge, color, "whitespace-nowrap")} title={`Ritmo: ${tokens(rate)} por hora`}>
      {text}
    </span>
  );
}

/**
 * Risco de estourar o limite por pessoa. O plano de cada um não vem na telemetria, então a régua é o que a pessoa já
 * viveu: o gasto nas 5 horas antes do primeiro erro de limite (429) ou, sem 429, o próprio recorde de 5 horas.
 */
export function RiskSection({ risk, dataSince }: { risk: AiUsageRisk[]; dataSince?: string | null }) {
  const hits = risk.reduce((sum, row) => sum + row.limit_hits, 0);
  return (
    <section className={card}>
      <div className={cn(cardHeader, "flex-wrap")}>
        <h2 className={cardTitle}>Risco de estourar o limite</h2>
        <div className="text-xs text-slate-500">
          {hits > 0 ? `${hits} erro${hits === 1 ? "" : "s"} de limite (429) no período` : "Nenhum erro de limite (429) no período"}
          {dataSince ? ` · dados desde ${formatDateTime(dataSince)}` : ""}
        </div>
      </div>
      <div className={table.wrap}>
        <table className={table.table}>
          <thead className={table.thead}>
            <tr>
              <th className={table.th}>Pessoa</th>
              <th className={table.th}>Situação</th>
              <th className={table.th}>Últimas 5 h</th>
              <th className={table.th} title="Estimativa pelo ritmo das últimas 2 horas, só para quem já levou um 429">Ao ritmo atual</th>
              <th className={table.thRight}>Recorde de 5 h</th>
              <th className={table.thRight}>Últimos 7 dias</th>
              <th className={table.thRight}>Recorde de 7 dias</th>
              <th className={table.thRight}>Limites (429)</th>
              <th className={table.th}>Leitura</th>
            </tr>
          </thead>
          <tbody>
            {risk.map((row) => {
              const level = LEVEL[row.level];
              const width = Math.min(100, row.current_pct_of_reference);
              return (
                <tr key={row.email} className={table.tr}>
                  <td className={table.tdStrong} title={row.email}>
                    {nameOf(row.email)}
                  </td>
                  <td className={table.td}>
                    <span className={cn(badge, level.tone, "whitespace-nowrap")}>{level.label}</span>
                  </td>
                  <td className={table.td}>
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-28 overflow-hidden rounded-full bg-slate-100" title={`Referência: ${row.reference}`}>
                        <div className="h-full" style={{ width: `${width}%`, background: level.bar }} />
                      </div>
                      <span className="whitespace-nowrap text-xs text-slate-600">
                        {tokens(row.current_5h_tokens)} · {row.current_pct_of_reference}%
                      </span>
                    </div>
                  </td>
                  <td className={table.td}>
                    <Projection row={row} />
                  </td>
                  <td className={cn(table.td, "text-right")} title={row.peak_5h_at ? `Em ${formatDateTime(row.peak_5h_at)}` : undefined}>
                    {tokens(row.peak_5h_tokens)}
                    {row.peak_pct_of_ceiling != null && <span className="block text-xs text-slate-500">{row.peak_pct_of_ceiling}% do teto</span>}
                  </td>
                  <td className={cn(table.td, "text-right")}>
                    {tokens(row.current_7d_tokens ?? 0)}
                    {row.week_ceiling_tokens != null && <span className="block text-xs text-slate-500">semana do 429: {tokens(row.week_ceiling_tokens)}</span>}
                  </td>
                  <td className={cn(table.td, "text-right")} title={row.peak_7d_at ? `Em ${formatDateTime(row.peak_7d_at)}` : undefined}>
                    {tokens(row.peak_7d_tokens ?? 0)}
                  </td>
                  <td className={cn(table.td, "text-right")} title={row.last_limit_hit_at ? `Último em ${formatDateTime(row.last_limit_hit_at)}` : undefined}>
                    {row.limit_hits > 0 ? row.limit_hits : "–"}
                    {row.observed_ceiling_tokens != null && <span className="block text-xs text-slate-500">teto {tokens(row.observed_ceiling_tokens)}</span>}
                  </td>
                  <td className={table.tdMuted}>{row.reason}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="flex items-start gap-2 border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        O plano de cada pessoa não aparece na telemetria. Quem já levou um 429 é medido pelo que tinha gasto nas 5 horas antes dele (o teto); quem
        nunca levou é medido pelo próprio recorde de 5 horas, então "100%" significa "no máximo que já usou", não "no limite do plano". A semana (7 dias) é só
        para acompanhar: mostra o consumo e o recorde, sem classificar ninguém. A tela fica mais precisa conforme os limites acontecem.
      </p>
    </section>
  );
}

function brt(value: string) {
  return formatDateTime(value);
}

/** Cada erro de limite (429) já registrado: quem, quando e o que tinha gasto antes. */
export function LimitHistorySection({ rows }: { rows: AiUsageLimitHit[] }) {
  return (
    <section className={card}>
      <div className={cn(cardHeader, "flex-wrap")}>
        <h2 className={cardTitle}>Estouros de limite</h2>
        <div className="text-xs text-slate-500">{rows.length} erro{rows.length === 1 ? "" : "s"} de limite (429) no período</div>
      </div>
      <div className={table.wrap}>
        <table className={table.table}>
          <thead className={table.thead}>
            <tr>
              <th className={table.th}>Quando</th>
              <th className={table.th}>Pessoa</th>
              <th className={table.th}>Modelo</th>
              <th className={table.th}>Projeto</th>
              <th className={table.thRight}>Gasto nas 5 h antes</th>
              <th className={table.thRight}>Gasto nos 7 dias antes</th>
              <th className={table.thRight}>Tempo de uso na janela</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={`${row.email}-${row.at}`} className={table.tr}>
                <td className={table.td}>{brt(row.at)}</td>
                <td className={table.tdStrong} title={row.email}>
                  {nameOf(row.email)}
                </td>
                <td className={table.td}>{row.model ? row.model.replace("claude-", "") : "–"}</td>
                <td className={table.td}>{row.repo_name === "(sem projeto)" ? "Sem projeto identificado" : row.repo_name}</td>
                <td className={cn(table.td, "text-right")}>{tokens(row.tokens_5h_before)}</td>
                <td className={cn(table.td, "text-right")}>{tokens(row.tokens_7d_before)}</td>
                <td className={cn(table.td, "text-right")}>
                  {row.minutes_into_window == null ? "–" : row.minutes_into_window >= 60 ? `${(row.minutes_into_window / 60).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} h` : `${row.minutes_into_window} min`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="flex items-start gap-2 border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        Só aparecem os erros 429 que a máquina enviou na telemetria. "Tempo de uso na janela" é o intervalo entre a primeira chamada das 5 horas anteriores e o erro.
      </p>
    </section>
  );
}

function fit(row: AiUsageModelsOfPerson): string {
  const total = row.models.reduce((sum, m) => sum + m.calls, 0);
  const opus = row.models.filter((m) => m.model.includes("opus")).reduce((sum, m) => sum + m.calls, 0);
  const out = row.models.reduce((sum, m) => sum + m.output_tokens, 0);
  if (total === 0) return "–";
  const share = opus / total;
  const perCall = out / total;
  if (share >= 0.9 && perCall < 1500) return "Quase só Opus com respostas curtas: o Sonnet resolveria boa parte e gasta menos do limite.";
  if (share >= 0.9) return "Quase só Opus. Vale reservar o Opus para o que é difícil.";
  if (share <= 0.1) return "Quase só Sonnet. Se faltar qualidade em algo difícil, vale testar o Opus.";
  return "Mistura os dois modelos.";
}

/** Qual modelo cada pessoa usa e se combina com o jeito dela de trabalhar (leitura simples, só sugestão). */
export function ModelsByPersonSection({ rows }: { rows: AiUsageModelsOfPerson[] }) {
  const ordered = [...rows].sort((a, b) => b.models.reduce((s, m) => s + m.tokens, 0) - a.models.reduce((s, m) => s + m.tokens, 0));
  return (
    <section className={card}>
      <div className={cn(cardHeader, "flex-wrap")}>
        <h2 className={cardTitle}>Modelo por pessoa</h2>
        <div className="text-xs text-slate-500">Parte das chamadas de cada modelo</div>
      </div>
      <div className={table.wrap}>
        <table className={table.table}>
          <thead className={table.thead}>
            <tr>
              <th className={table.th}>Pessoa</th>
              <th className={table.th}>Modelos usados</th>
              <th className={table.th}>Leitura</th>
            </tr>
          </thead>
          <tbody>
            {ordered.map((row) => {
              const total = row.models.reduce((sum, m) => sum + m.calls, 0);
              return (
                <tr key={row.email} className={table.tr}>
                  <td className={table.tdStrong} title={row.email}>
                    {nameOf(row.email)}
                  </td>
                  <td className={table.td}>
                    <div className="flex flex-wrap gap-1.5">
                      {row.models.map((m) => (
                        <span key={m.model} className={cn(badge, tone.neutral, "whitespace-nowrap")} title={`${m.calls} chamadas · ${tokens(m.tokens)} tokens`}>
                          {m.model.replace("claude-", "")} · {total > 0 ? Math.round((m.calls / total) * 100) : 0}%
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className={table.tdMuted}>{fit(row)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
