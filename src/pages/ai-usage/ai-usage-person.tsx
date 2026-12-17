import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { getAiUsagePerson, type AiUsageFilter, type AiUsagePersonDetail, type AiUsagePersonSection } from "@/services/api/ai-usage";
import { formatDateTime } from "@/lib/format";
import { badge, card, cardBody, cardHeader, cardTitle, filterChip, table, tone } from "@/lib/ui";
import { cn } from "@/lib/utils";

/**
 * Tudo que a telemetria guardou de uma pessoa no período (GET /api/v1/ai-usage/person): chamadas ao modelo,
 * ferramentas, sessões, eventos e contadores. O texto de pedidos e respostas nunca é gravado, então não existe aqui.
 */

const TABS = ["Chamadas", "Ferramentas", "Sessões", "Eventos", "Contadores"] as const;
type Tab = (typeof TABS)[number];
const SECTION: Record<Tab, AiUsagePersonSection> = { Chamadas: "calls", Ferramentas: "tools", Sessões: "sessions", Eventos: "events", Contadores: "metrics" };
/** Linhas por página: a lista inteira (milhares de linhas) travava a tela. */
const PAGE_SIZE = 25;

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

/** Demais campos que a máquina enviou, em uma linha (o texto completo aparece ao passar o mouse). */
function ExtraCell({ value }: { value: string | null | undefined }) {
  return (
    <td className={cn(table.tdMuted, "font-mono text-xs")} title={value ?? undefined}>
      <span className={table.truncate}>{value ?? "–"}</span>
    </td>
  );
}

function Pager({ offset, total, shown, onPage }: { offset: number; total: number; shown: number; onPage: (offset: number) => void }) {
  if (total <= PAGE_SIZE && offset === 0) return null;
  const from = shown === 0 ? 0 : offset + 1;
  const to = offset + shown;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
      <span>
        Mostrando {from.toLocaleString("pt-BR")}–{to.toLocaleString("pt-BR")} de {total.toLocaleString("pt-BR")}, das mais recentes para as mais antigas. Os totais da tela cobrem o período inteiro.
      </span>
      <span className="flex gap-1.5">
        <button type="button" className={filterChip(false)} disabled={offset === 0} onClick={() => onPage(Math.max(0, offset - PAGE_SIZE))}>
          Anterior
        </button>
        <button type="button" className={filterChip(false)} disabled={to >= total} onClick={() => onPage(offset + PAGE_SIZE)}>
          Próxima
        </button>
      </span>
    </div>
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
              <th className={table.th}>Campos guardados</th>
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
                <ExtraCell value={c.extra} />
              </tr>
            ))}
          </tbody>
        </table>
      </div>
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
              <th className={table.th}>Campos guardados</th>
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
                <ExtraCell value={t.extra} />
              </tr>
            ))}
          </tbody>
        </table>
      </div>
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
                  <th className={table.th}>Campos guardados</th>
                </tr>
              </thead>
              <tbody>
                {data.session_starts.map((s, index) => (
                  <tr key={`${s.at}-${index}`} className={table.tr}>
                    <td className={cn(table.td, "whitespace-nowrap")}>{formatDateTime(s.at)}</td>
                    <td className={table.td}>{s.start_type === "fresh" ? "Nova" : (s.start_type ?? "–")}</td>
                    <td className={table.tdMuted}>{short(s.session_id)}</td>
                    <td className={table.tdMuted}>{s.repo_name ?? "–"}</td>
                    <ExtraCell value={s.extra} />
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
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
  // A página volta ao início sozinha quando o filtro ou a aba muda (a posição vale só para a combinação em que foi escolhida).
  const [position, setPosition] = useState({ key: "", offset: 0 });
  const section = SECTION[tab];
  const positionKey = `${filter.email}|${filter.days}|${filter.from ?? ""}|${filter.to ?? ""}|${section}`;
  const offset = position.key === positionKey ? position.offset : 0;
  const setOffset = (value: number) => setPosition({ key: positionKey, offset: value });
  const query = useQuery({
    queryKey: ["ai-usage-person", filter, section, offset],
    queryFn: () => getAiUsagePerson(filter, { section, offset, limit: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });
  const data = query.data;
  const shown = data ? Math.max(data.calls.length, data.tool_calls.length, data.sessions.length, data.session_starts.length, data.events.length) : 0;
  const total = data ? Math.max(data.calls_total, data.tool_calls_total, data.sessions_total, data.session_starts_total, data.events_total) : 0;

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
          {tab !== "Contadores" && <Pager offset={offset} total={total} shown={shown} onPage={setOffset} />}
          <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
            Tudo que a máquina envia é guardado (números, nomes técnicos, plano, sistema, terminal), menos o texto dos pedidos e das respostas, que nunca é gravado.
          </p>
        </>
      )}
    </section>
  );
}
