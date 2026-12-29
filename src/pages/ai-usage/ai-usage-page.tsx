import { useState, type ReactNode } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Info, RefreshCw } from "lucide-react";

import { PageHeader } from "@/components/common/page-header";
import { getAiUsageSummary, type AiUsageFilter, type AiUsagePerson, type AiUsageSummary } from "@/services/api/ai-usage";
import { badge, btn, card, cardBody, cardHeader, cardTitle, filterChip, input as inputClass, table, tone } from "@/lib/ui";
import { cn } from "@/lib/utils";
import { AiUsageSamplePage } from "./ai-usage-sample-page";
import { PersonDetailSection } from "./ai-usage-person";
import { LimitHistorySection, ModelsByPersonSection, RiskSection } from "./ai-usage-risk";
import { UnassignedSessionsSection } from "./ai-usage-unassigned";

/**
 * AI Usage: consumo do Claude Code pela equipe, em tokens, a partir da telemetria enviada pelas máquinas
 * (backend: GET /api/v1/ai-usage/summary). Mostra só o que já é medido; a divisão em exploração do projeto,
 * arquivo lido de novo e retentativas ainda não é calculada e aparece na tela de exemplo.
 */

const PERIODS = [
  { label: "7 dias", days: 7 },
  { label: "30 dias", days: 30 },
  { label: "90 dias", days: 90 },
] as const;

function tokens(value: number) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toLocaleString("pt-BR", { maximumFractionDigits: value >= 10_000_000 ? 0 : 1 })} mi`;
  if (value >= 1_000) return `${Math.round(value / 1_000).toLocaleString("pt-BR")} mil`;
  return value.toLocaleString("pt-BR");
}
function pct(part: number, whole: number) {
  return whole > 0 ? `${Math.round((part / whole) * 100)}%` : "–";
}
function hours(seconds: number) {
  return seconds > 0 ? `${(seconds / 3600).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} h` : "–";
}
function nameOf(email: string) {
  return email.includes("@") ? email.split("@")[0] : email;
}

function Kpi({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className={cn(card, "px-4 py-3")}>
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-slate-900">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

function Section({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className={card}>
      <div className={cn(cardHeader, "flex-wrap")}>
        <h2 className={cardTitle}>{title}</h2>
        {aside && <div className="text-xs text-slate-500">{aside}</div>}
      </div>
      {children}
    </section>
  );
}

function reading(person: AiUsagePerson): { text: string; tone: string } {
  if (person.tokens > 0 && person.pause_recreated_tokens / person.tokens >= 0.15) return { text: "Pausas longas", tone: tone.warning };
  if (person.sessions >= 5 && person.new_sessions / Math.max(1, person.new_sessions + person.resumed_sessions) >= 0.6) return { text: "Muitas sessões novas", tone: tone.warning };
  if (person.tokens > 0 && person.fixed_tokens / person.tokens >= 0.3) return { text: "Carga fixa alta", tone: tone.warning };
  return { text: "Dentro do esperado", tone: tone.neutral };
}

function RealView({ data }: { data: AiUsageSummary }) {
  const total = data.total_tokens;
  const sessions = data.people.reduce((sum, p) => sum + p.sessions, 0);
  const fixed = data.people.reduce((sum, p) => sum + p.fixed_tokens, 0);
  const pause = data.people.reduce((sum, p) => sum + p.pause_recreated_tokens, 0);
  const newSessions = data.people.reduce((sum, p) => sum + p.new_sessions, 0);
  const startedSessions = data.people.reduce((sum, p) => sum + p.new_sessions + p.resumed_sessions, 0);
  const rest = Math.max(0, total - fixed - pause);
  const people = data.people.map((p) => p.email);

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Kpi label="Tokens totais" value={tokens(total)} hint="entrada, saída e cache" />
        <Kpi label="Chamadas ao modelo" value={data.calls.toLocaleString("pt-BR")} />
        <Kpi label="Sessões" value={sessions.toLocaleString("pt-BR")} hint={sessions > 0 ? `${tokens(total / sessions)} por sessão` : undefined} />
        <Kpi label="Carga fixa" value={pct(fixed, total)} hint="1ª chamada de cada sessão" />
        <Kpi label="Cache recriado após pausa" value={pct(pause, total)} hint={tokens(pause)} />
      </div>

      {data.risk && data.risk.length > 0 && <RiskSection risk={data.risk} dataSince={data.data_since} />}

      {data.limit_history && data.limit_history.length > 0 && <LimitHistorySection rows={data.limit_history} />}

      <Section title="Para onde vão os tokens" aside="Equipe">
        <div className={cardBody}>
          <div className="flex h-4 w-full gap-0.5 overflow-hidden rounded-full bg-slate-100">
            <div title={`Carga fixa: ${tokens(fixed)}`} style={{ width: `${(fixed / Math.max(total, 1)) * 100}%`, background: "#2563eb" }} />
            <div title={`Cache recriado após pausa: ${tokens(pause)}`} style={{ width: `${(pause / Math.max(total, 1)) * 100}%`, background: "#d97706" }} />
            <div title={`Demais chamadas: ${tokens(rest)}`} style={{ width: `${(rest / Math.max(total, 1)) * 100}%`, background: "#059669" }} />
          </div>
          <div className={cn(table.wrap, "mt-4")}>
            <table className={table.table}>
              <thead className={table.thead}>
                <tr>
                  <th className={table.th}>Tipo</th>
                  <th className={table.thRight}>Tokens</th>
                  <th className={table.thRight}>Parte</th>
                  <th className={table.th}>Como o Regente identifica</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { label: "Carga fixa da sessão", color: "#2563eb", value: fixed, how: "Entrada e cache criado na primeira chamada de cada sessão: instruções, ferramentas e contexto." },
                  { label: "Cache recriado após pausa", color: "#d97706", value: pause, how: "Cache criado de novo depois de uma pausa maior que a validade dele (5 min, ou 1 h quando o cache é de 1 h). Evitável." },
                  { label: "Demais chamadas", color: "#059669", value: rest, how: "Trabalho, leitura do projeto e o restante. A separação em exploração, arquivo lido de novo e retentativas ainda não é calculada." },
                ].map((row) => (
                  <tr key={row.label} className={table.tr}>
                    <td className={table.tdStrong}>
                      <span className="mr-2 inline-block h-2.5 w-2.5 rounded-sm align-middle" style={{ background: row.color }} />
                      {row.label}
                    </td>
                    <td className={cn(table.td, "text-right")}>{tokens(row.value)}</td>
                    <td className={cn(table.td, "text-right")}>{pct(row.value, total)}</td>
                    <td className={table.tdMuted}>{row.how}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Section>

      <Section title="Pessoas, ordenadas por consumo">
        <div className={table.wrap}>
          <table className={table.table}>
            <thead className={table.thead}>
              <tr>
                <th className={table.th}>Pessoa</th>
                <th className={table.thRight}>Tokens</th>
                <th className={table.thRight}>Sessões</th>
                <th className={table.thRight}>Por sessão</th>
                <th className={table.thRight}>Sessão nova</th>
                <th className={table.thRight}>Carga fixa</th>
                <th className={table.thRight}>Após pausa</th>
                <th className={table.thRight}>Commits</th>
                <th className={table.thRight}>Linhas</th>
                <th className={table.thRight}>Tempo ativo</th>
                <th className={table.th}>Leitura do consumo</th>
              </tr>
            </thead>
            <tbody>
              {data.people.map((p) => {
                const read = reading(p);
                const started = p.new_sessions + p.resumed_sessions;
                return (
                  <tr key={p.email} className={table.tr}>
                    <td className={table.tdStrong} title={p.email}>
                      {nameOf(p.email)}
                    </td>
                    <td className={cn(table.td, "text-right")}>{tokens(p.tokens)}</td>
                    <td className={cn(table.td, "text-right")}>{p.sessions}</td>
                    <td className={cn(table.td, "text-right")}>{p.sessions > 0 ? tokens(p.tokens / p.sessions) : "–"}</td>
                    <td className={cn(table.td, "text-right")}>{pct(p.new_sessions, started)}</td>
                    <td className={cn(table.td, "text-right")}>{pct(p.fixed_tokens, p.tokens)}</td>
                    <td className={cn(table.td, "text-right")}>{pct(p.pause_recreated_tokens, p.tokens)}</td>
                    <td className={cn(table.td, "text-right")}>{p.commits || "–"}</td>
                    <td className={cn(table.td, "text-right")}>{p.lines_added ? p.lines_added.toLocaleString("pt-BR") : "–"}</td>
                    <td className={cn(table.td, "text-right")}>{hours(p.active_cli_seconds)}</td>
                    <td className={table.td}>
                      <span className={cn(badge, read.tone)}>{read.text}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
          Sessão nova = abriu do zero; as demais foram retomadas. As sessões novas contadas aqui ({newSessions} de {startedSessions}) vêm da métrica de início de sessão.
        </p>
      </Section>

      <Section title="Consumo por projeto e rateio" aside="Participação de cada pessoa nos tokens do projeto (projeto = repositório git)">
        <div className={table.wrap}>
          <table className={table.table}>
            <thead className={table.thead}>
              <tr>
                <th className={table.th}>Projeto</th>
                <th className={table.thRight}>Tokens</th>
                <th className={table.thRight}>Fatia</th>
                {people.map((email) => (
                  <th key={email} className={table.thRight} title={email}>
                    {nameOf(email)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.projects.map((project) => (
                <tr key={project.repo_name} className={table.tr}>
                  <td className={table.tdStrong}>{project.repo_name === "(sem projeto)" ? "Sem projeto identificado" : project.repo_name}</td>
                  <td className={cn(table.td, "text-right")}>{tokens(project.tokens)}</td>
                  <td className={cn(table.td, "text-right")}>{pct(project.tokens, total)}</td>
                  {people.map((email) => {
                    const value = project.by_person[email] ?? 0;
                    const share = project.tokens > 0 ? value / project.tokens : 0;
                    return (
                      <td key={email} className={cn(table.td, "text-right")}>
                        {value > 0 ? (
                          <span className={cn("inline-block min-w-[44px] rounded-md px-1.5 py-0.5 text-center text-xs", share >= 0.5 && "font-semibold text-blue-900")} style={{ background: `rgba(37,99,235,${Math.min(share, 0.7) * 0.6})` }}>
                            {pct(value, project.tokens)}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-300">–</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
          "Sem projeto identificado" é pasta sem repositório git ou sem remoto. Ligar essas pastas a um projeto no cadastro do Regente ainda não existe.
        </p>
      </Section>

      <Section title="Consumo por modelo">
        <div className={table.wrap}>
          <table className={table.table}>
            <thead className={table.thead}>
              <tr>
                <th className={table.th}>Modelo</th>
                <th className={cn(table.th, "min-w-[220px]")}>Tokens</th>
                <th className={table.thRight}>Fatia</th>
                <th className={table.thRight}>Chamadas</th>
              </tr>
            </thead>
            <tbody>
              {data.models.map((m) => (
                <tr key={m.model} className={table.tr}>
                  <td className={table.tdStrong}>{m.model}</td>
                  <td className={table.td}>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full bg-blue-600" style={{ width: `${(m.tokens / Math.max(total, 1)) * 100}%` }} />
                    </div>
                    <span className="text-xs text-slate-500">{tokens(m.tokens)}</span>
                  </td>
                  <td className={cn(table.td, "text-right")}>{pct(m.tokens, total)}</td>
                  <td className={cn(table.td, "text-right")}>{m.calls.toLocaleString("pt-BR")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      {data.models_by_person && data.models_by_person.length > 0 && <ModelsByPersonSection rows={data.models_by_person} />}
    </>
  );
}

/** AAAA-MM-DD no calendário local (a equipe está em Brasília; o backend conta o dia em Brasília). */
function isoDay(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

type Period = { kind: "days"; days: number } | { kind: "today" } | { kind: "yesterday" } | { kind: "range"; from: string; to: string };

function periodLabel(period: Period) {
  if (period.kind === "days") return `os últimos ${period.days} dias`;
  if (period.kind === "today") return "hoje";
  if (period.kind === "yesterday") return "ontem";
  return period.from === period.to ? `o dia ${period.from.split("-").reverse().join("/")}` : `${period.from.split("-").reverse().join("/")} a ${period.to.split("-").reverse().join("/")}`;
}

export function AiUsagePage() {
  const [period, setPeriod] = useState<Period>({ kind: "today" }); // abre em "Hoje": é o que se olha no dia a dia e a consulta de 30 dias pesa
  const [email, setEmail] = useState("");
  const [sample, setSample] = useState(false);

  const filter: AiUsageFilter = {
    days: period.kind === "days" ? period.days : 1,
    ...(period.kind === "today" ? { from: isoDay(0), to: isoDay(0) } : {}),
    ...(period.kind === "yesterday" ? { from: isoDay(-1), to: isoDay(-1) } : {}),
    ...(period.kind === "range" ? { from: period.from, to: period.to } : {}),
    ...(email ? { email } : {}),
  };
  const query = useQuery({ queryKey: ["ai-usage-summary", filter], queryFn: () => getAiUsageSummary(filter), enabled: !sample, placeholderData: keepPreviousData });

  if (sample) return <AiUsageSamplePage onExit={() => setSample(false)} />;

  const data = query.data;
  const people = data?.all_people ?? [];
  const options = email && !people.includes(email) ? [email, ...people] : people;
  const rangeFrom = period.kind === "range" ? period.from : isoDay(period.kind === "yesterday" ? -1 : 0);
  const rangeTo = period.kind === "range" ? period.to : rangeFrom;
  return (
    <div className="space-y-5">
      <section className={card}>
        <PageHeader
          title="AI usage"
          description="Consumo do Claude Code pela equipe, em tokens, a partir da telemetria enviada pelas máquinas."
          actions={
            <button type="button" className={btn.secondary} onClick={() => query.refetch()} disabled={query.isFetching}>
              <RefreshCw className={cn("h-4 w-4", query.isFetching && "animate-spin")} />
              Atualizar
            </button>
          }
        />
        <div className="flex flex-wrap items-end gap-x-6 gap-y-3 border-t border-slate-100 px-5 py-4">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium uppercase tracking-wide text-slate-500">Período</span>
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Período">
              <button type="button" aria-pressed={period.kind === "today"} className={filterChip(period.kind === "today")} onClick={() => setPeriod({ kind: "today" })}>
                Hoje
              </button>
              <button type="button" aria-pressed={period.kind === "yesterday"} className={filterChip(period.kind === "yesterday")} onClick={() => setPeriod({ kind: "yesterday" })}>
                Ontem
              </button>
              {PERIODS.map((p) => (
                <button
                  key={p.days}
                  type="button"
                  aria-pressed={period.kind === "days" && period.days === p.days}
                  className={filterChip(period.kind === "days" && period.days === p.days)}
                  onClick={() => setPeriod({ kind: "days", days: p.days })}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium uppercase tracking-wide text-slate-500">Datas</span>
            <div className="flex items-center gap-2">
              <input
                type="date"
                aria-label="Data inicial"
                className={cn(inputClass, "w-[10.5rem]")}
                value={rangeFrom}
                max={isoDay(0)}
                onChange={(event) => event.target.value && setPeriod({ kind: "range", from: event.target.value, to: event.target.value > rangeTo ? event.target.value : rangeTo })}
              />
              <span className="text-sm text-slate-500">até</span>
              <input
                type="date"
                aria-label="Data final"
                className={cn(inputClass, "w-[10.5rem]")}
                value={rangeTo}
                min={rangeFrom}
                max={isoDay(0)}
                onChange={(event) => event.target.value && setPeriod({ kind: "range", from: rangeFrom, to: event.target.value })}
              />
            </div>
          </div>
          <div className="flex min-w-[16rem] flex-col gap-1.5">
            <span className="text-xs font-medium uppercase tracking-wide text-slate-500">Pessoa</span>
            <select aria-label="Pessoa" className={inputClass} value={email} onChange={(event) => setEmail(event.target.value)}>
              <option value="">Todas as pessoas</option>
              {options.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {query.isLoading && <p className="px-1 text-sm text-slate-500">Carregando…</p>}

      {query.isError && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <p>Não foi possível carregar o consumo. Esta tela é só para administradores; se for o seu caso, tente atualizar em instantes.</p>
        </div>
      )}

      {data && data.calls === 0 && (
        <section className={card}>
          <div className={cn(cardBody, "space-y-3")}>
            <h2 className={cardTitle}>Ainda não chegou telemetria</h2>
            <p className="text-sm text-slate-600">
              Nenhuma chamada do Claude Code foi recebida em {periodLabel(period)}
              {email ? ` para ${email}` : ""}. Se for um filtro curto, tente outro período; senão, os dados aparecem quando o Claude Code das máquinas for configurado para enviar a telemetria ao Regente
              (veja <code>docs/INTEGRACAO_TELEMETRIA_CLAUDE.md</code> no backend) e as pessoas voltarem a usá-lo.
            </p>
            <button type="button" className={btn.secondary} onClick={() => setSample(true)}>
              Ver a tela com dados de exemplo
            </button>
          </div>
        </section>
      )}

      {data && data.calls > 0 && <RealView data={data} />}

      {data && data.calls > 0 && <UnassignedSessionsSection key={JSON.stringify(filter)} filter={filter} />}

      {email && <PersonDetailSection filter={{ ...filter, email }} />}
    </div>
  );
}
