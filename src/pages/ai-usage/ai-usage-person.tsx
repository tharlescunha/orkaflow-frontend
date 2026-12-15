import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { getAiUsagePerson, type AiUsageFilter, type AiUsagePersonDetail } from "@/services/api/ai-usage";
import { formatDateTime } from "@/lib/format";
import { badge, card, cardBody, cardHeader, cardTitle, filterChip, table, tone } from "@/lib/ui";
import { cn } from "@/lib/utils";

/**
 * Tudo que a telemetria guardou de uma pessoa no período (GET /api/v1/ai-usage/person): chamadas ao modelo,
 * ferramentas, sessões, eventos e contadores. O texto de pedidos e respostas nunca é gravado, então não existe aqui.
 */

const TABS = ["Chamadas", "Ferramentas", "Sessões", "Eventos", "Contadores"] as const;
type Tab = (typeof TABS)[number];

function n(value: number | null | undefined) {
  return value === null || value === undefined ? "–" : value.toLocaleString("pt-BR");
}
function bytes(value: number | null | undefined) {
  if (value === null || value === undefined) return "–";
  if (value >= 1_048_576) return `${(value / 1_048_576).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB`;
  if (value >= 1024) return `${Math.round(value / 1024).toLocaleString("pt-BR")} KB`;
  return `${value} B`;
}
function ms(value: number | null | undefined) {
  if (value === null || value === undefined) return "–";
  return value >= 1000 ? `${(value / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} s` : `${value} ms`;
}
function short(value: string | null | undefined, size = 8) {
  return value ? value.slice(0, size) : "–";
}

function Empty({ text }: { text: string }) {
  return <p className="px-5 py-6 text-sm text-slate-500">{text}</p>;
}

function Note({ shown, total, label }: { shown: number; total?: number; label: string }) {
  if (total !== undefined && total <= shown) return null;
  return (
    <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
      Mostrando as {shown.toLocaleString("pt-BR")} {label} mais recentes{total !== undefined ? ` de ${total.toLocaleString("pt-BR")}` : ""}. Os totais da tela cobrem o período inteiro.
    </p>
  );
}

function CallsTab({ data }: { data: AiUsagePersonDetail }) {
  if (data.calls.length === 0) return <Empty text="Nenhuma chamada ao modelo no período." />;
  return (
    <>
      <div className={table.wrap}>
        <table className={table.table}>
          <thead className={table.thead}>
            <tr>
              <th className={table.th}>Quando</th>
              <th className={table.th}>Modelo</th>
              <th className={table.th}>Origem</th>
              <th className={table.thRight}>Entrada</th>
              <th className={table.thRight}>Saída</th>
              <th className={table.thRight}>Cache lido</th>
              <th className={table.thRight}>Cache criado</th>
              <th className={table.thRight}>Duração</th>
              <th className={table.thRight}>1º token</th>
              <th className={table.th}>Esforço</th>
              <th className={table.th}>Projeto</th>
              <th className={table.th}>Sessão</th>
            </tr>
          </thead>
          <tbody>
            {data.calls.map((c, index) => (
              <tr key={`${c.at}-${index}`} className={table.tr}>
                <td className={cn(table.td, "whitespace-nowrap")}>{formatDateTime(c.at)}</td>
                <td className={table.td}>{c.model ?? "–"}</td>
                <td className={table.tdMuted}>{c.query_source ?? "–"}</td>
                <td className={cn(table.td, "text-right")}>{n(c.input_tokens)}</td>
                <td className={cn(table.td, "text-right")}>{n(c.output_tokens)}</td>
                <td className={cn(table.td, "text-right")}>{n(c.cache_read_tokens)}</td>
                <td className={cn(table.td, "text-right")} title={c.cache_creation_1h_tokens ? `${n(c.cache_creation_1h_tokens)} no cache de 1 h` : undefined}>
                  {n(c.cache_creation_tokens)}
                </td>
                <td className={cn(table.td, "text-right")}>{ms(c.duration_ms)}</td>
                <td className={cn(table.td, "text-right")}>{ms(c.ttft_ms)}</td>
                <td className={table.tdMuted}>{[c.effort, c.speed].filter(Boolean).join(" · ") || "–"}</td>
                <td className={table.tdMuted}>{c.repo_name ?? "–"}</td>
                <td className={table.tdMuted} title={c.session_id ?? undefined}>
                  {short(c.session_id)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Note shown={data.calls.length} total={data.calls_total} label="chamadas" />
    </>
  );
}

function ToolsTab({ data }: { data: AiUsagePersonDetail }) {
  if (data.tools.length === 0) return <Empty text="Nenhuma ferramenta registrada no período." />;
  return (
    <>
      <div className={table.wrap}>
        <table className={table.table}>
          <thead className={table.thead}>
            <tr>
              <th className={table.th}>Ferramenta</th>
              <th className={table.thRight}>Usos</th>
              <th className={table.thRight}>Falhas</th>
              <th className={table.thRight}>Duração média</th>
              <th className={table.thRight}>Enviado</th>
              <th className={table.thRight}>Devolvido</th>
            </tr>
          </thead>
          <tbody>
            {data.tools.map((t) => (
              <tr key={t.tool_name} className={table.tr}>
                <td className={table.tdStrong}>{t.tool_name}</td>
                <td className={cn(table.td, "text-right")}>{n(t.uses)}</td>
                <td className={cn(table.td, "text-right")}>{t.failures ? n(t.failures) : "–"}</td>
                <td className={cn(table.td, "text-right")}>{ms(t.avg_duration_ms)}</td>
                <td className={cn(table.td, "text-right")}>{bytes(t.input_bytes)}</td>
                <td className={cn(table.td, "text-right")}>{bytes(t.result_bytes)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t border-slate-100 px-5 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Usos mais recentes</p>
      <div className={table.wrap}>
        <table className={table.table}>
          <thead className={table.thead}>
            <tr>
              <th className={table.th}>Quando</th>
              <th className={table.th}>Ferramenta</th>
              <th className={table.th}>Resultado</th>
              <th className={table.thRight}>Duração</th>
              <th className={table.thRight}>Enviado</th>
              <th className={table.thRight}>Devolvido</th>
              <th className={table.th}>Arquivo</th>
            </tr>
          </thead>
          <tbody>
            {data.tool_calls.map((t, index) => (
              <tr key={`${t.at}-${index}`} className={table.tr}>
                <td className={cn(table.td, "whitespace-nowrap")}>{formatDateTime(t.at)}</td>
                <td className={table.td}>{t.tool_name}</td>
                <td className={table.td}>
                  {t.success === null ? "–" : <span className={cn(badge, t.success ? tone.success : tone.danger)}>{t.success ? "ok" : "falhou"}</span>}
                </td>
                <td className={cn(table.td, "text-right")}>{ms(t.duration_ms)}</td>
                <td className={cn(table.td, "text-right")}>{bytes(t.input_size_bytes)}</td>
                <td className={cn(table.td, "text-right")}>{bytes(t.result_size_bytes)}</td>
                <td className={table.tdMuted} title={t.file_path ?? undefined}>
                  <span className={table.truncate}>{t.file_path ?? "–"}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Note shown={data.tool_calls.length} label="ferramentas usadas" />
    </>
  );
}

function SessionsTab({ data }: { data: AiUsagePersonDetail }) {
  if (data.sessions.length === 0 && data.session_starts.length === 0) return <Empty text="Nenhuma sessão no período." />;
  return (
    <>
      <div className={table.wrap}>
        <table className={table.table}>
          <thead className={table.thead}>
            <tr>
              <th className={table.th}>Sessão</th>
              <th className={table.th}>Primeira chamada</th>
              <th className={table.th}>Última chamada</th>
              <th className={table.thRight}>Chamadas</th>
              <th className={table.thRight}>Tokens</th>
              <th className={table.th}>Projeto</th>
            </tr>
          </thead>
          <tbody>
            {data.sessions.map((s) => (
              <tr key={s.session_id} className={table.tr}>
                <td className={table.td} title={s.session_id}>
                  {short(s.session_id)}
                </td>
                <td className={cn(table.td, "whitespace-nowrap")}>{formatDateTime(s.first_at)}</td>
                <td className={cn(table.td, "whitespace-nowrap")}>{formatDateTime(s.last_at)}</td>
                <td className={cn(table.td, "text-right")}>{n(s.calls)}</td>
                <td className={cn(table.td, "text-right")}>{n(s.tokens)}</td>
                <td className={table.tdMuted}>{s.repo_name ?? "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data.session_starts.length > 0 && (
        <>
          <p className="border-t border-slate-100 px-5 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Inícios de sessão</p>
          <div className={table.wrap}>
            <table className={table.table}>
              <thead className={table.thead}>
                <tr>
                  <th className={table.th}>Quando</th>
                  <th className={table.th}>Tipo</th>
                  <th className={table.th}>Sessão</th>
                  <th className={table.th}>Projeto</th>
                </tr>
              </thead>
              <tbody>
                {data.session_starts.map((s, index) => (
                  <tr key={`${s.at}-${index}`} className={table.tr}>
                    <td className={cn(table.td, "whitespace-nowrap")}>{formatDateTime(s.at)}</td>
                    <td className={table.td}>{s.start_type === "fresh" ? "Nova" : (s.start_type ?? "–")}</td>
                    <td className={table.tdMuted}>{short(s.session_id)}</td>
                    <td className={table.tdMuted}>{s.repo_name ?? "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      <Note shown={data.sessions.length} label="sessões" />
    </>
  );
}

function EventsTab({ data }: { data: AiUsagePersonDetail }) {
  if (data.event_counts.length === 0) return <Empty text="Nenhum evento (erros de chamada, compactações, subagentes) no período." />;
  return (
    <>
      <div className="flex flex-wrap gap-2 px-5 py-4">
        {data.event_counts.map((e) => (
          <span key={e.event_name} className={cn(badge, tone.neutral)}>
            {e.event_name}: {n(e.count)}
          </span>
        ))}
      </div>
      <div className={table.wrap}>
        <table className={table.table}>
          <thead className={table.thead}>
            <tr>
              <th className={table.th}>Quando</th>
              <th className={table.th}>Evento</th>
              <th className={table.th}>Modelo</th>
              <th className={table.th}>Campos guardados</th>
              <th className={table.th}>Sessão</th>
            </tr>
          </thead>
          <tbody>
            {data.events.map((e, index) => (
              <tr key={`${e.at}-${index}`} className={table.tr}>
                <td className={cn(table.td, "whitespace-nowrap")}>{formatDateTime(e.at)}</td>
                <td className={table.tdStrong}>{e.event_name}</td>
                <td className={table.tdMuted}>{e.model ?? "–"}</td>
                <td className={cn(table.tdMuted, "font-mono text-xs")}>{e.attrs ?? "–"}</td>
                <td className={table.tdMuted}>{short(e.session_id)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Note shown={data.events.length} label="ocorrências" />
    </>
  );
}

function MetricsTab({ data }: { data: AiUsagePersonDetail }) {
  if (data.metrics.length === 0) return <Empty text="Nenhum contador (linhas de código, commits, pull requests, tempo ativo) no período." />;
  return (
    <div className={table.wrap}>
      <table className={table.table}>
        <thead className={table.thead}>
          <tr>
            <th className={table.th}>Contador</th>
            <th className={table.th}>Tipo</th>
            <th className={table.thRight}>Total</th>
            <th className={table.thRight}>Registros</th>
          </tr>
        </thead>
        <tbody>
          {data.metrics.map((m) => (
            <tr key={`${m.metric}-${m.kind}`} className={table.tr}>
              <td className={table.tdStrong}>{m.metric}</td>
              <td className={table.tdMuted}>{m.kind ?? "–"}</td>
              <td className={cn(table.td, "text-right")}>{m.total.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}</td>
              <td className={cn(table.td, "text-right")}>{n(m.records)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function PersonDetailSection({ filter }: { filter: AiUsageFilter & { email: string } }) {
  const [tab, setTab] = useState<Tab>("Chamadas");
  const query = useQuery({ queryKey: ["ai-usage-person", filter], queryFn: () => getAiUsagePerson(filter) });
  const data = query.data;

  return (
    <section className={card}>
      <div className={cn(cardHeader, "flex-wrap")}>
        <h2 className={cardTitle}>Tudo que a telemetria guardou de {filter.email}</h2>
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Tipo de dado">
          {TABS.map((name) => (
            <button key={name} type="button" aria-pressed={tab === name} className={filterChip(tab === name)} onClick={() => setTab(name)}>
              {name}
            </button>
          ))}
        </div>
      </div>
      {query.isLoading && <p className={cn(cardBody, "text-sm text-slate-500")}>Carregando…</p>}
      {query.isError && <p className={cn(cardBody, "text-sm text-red-700")}>Não foi possível carregar o detalhe desta pessoa.</p>}
      {data && (
        <>
          {tab === "Chamadas" && <CallsTab data={data} />}
          {tab === "Ferramentas" && <ToolsTab data={data} />}
          {tab === "Sessões" && <SessionsTab data={data} />}
          {tab === "Eventos" && <EventsTab data={data} />}
          {tab === "Contadores" && <MetricsTab data={data} />}
          <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
            Só o que o Regente grava: números e nomes técnicos. O texto dos pedidos e das respostas nunca é guardado.
          </p>
        </>
      )}
    </section>
  );
}
