import { useMemo, useState, type ReactNode } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, RefreshCw, Search } from "lucide-react";

import { PageHeader } from "@/components/common/page-header";
import { getAzureResources, getAzureUsage, saveAzureResourceNote, type AzureCostKind, type AzureResource, type AzureUsage, type AzureUsageVerdict } from "@/services/api/azure-inventory";
import { badge, btn, card, filterChip, input as inputClass, table, tone } from "@/lib/ui";
import { cn } from "@/lib/utils";

/**
 * Azure > Serviços: o que existe na assinatura do Azure, em que plano está e quanto custa por mês (ESTIMATIVA pela
 * tabela de preços, não a fatura). Backend: GET /api/v1/azure/resources. A descrição e o responsável são digitados aqui.
 */

const COST_LABEL: Record<AzureCostKind, { text: string; tone: string }> = {
  fixo: { text: "Valor de tabela", tone: tone.info },
  gratis: { text: "Grátis", tone: tone.success },
  calculado: { text: "Calculado pelo uso", tone: tone.info },
  variavel: { text: "Sem medição", tone: tone.neutral },
  ver_database: { text: "Ver em Database", tone: tone.neutral },
  dentro_do_plano: { text: "No plano", tone: tone.neutral },
  desconhecido: { text: "Sem preço", tone: tone.warning },
};

function usd(value: number) {
  if (value > 0 && value < 0.01) return "< US$ 0,01";
  return `US$ ${value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
function brl(value: number) {
  return `R$ ${value.toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

function Kpi({ label, value, hint }: { label: string; value: string; hint?: ReactNode }) {
  return (
    <div className={cn(card, "px-4 py-3")}>
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-slate-900">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

function CostCell({ item, rate }: { item: AzureResource; rate: number }) {
  const label = COST_LABEL[item.cost_kind];
  if ((item.cost_kind === "fixo" || item.cost_kind === "calculado") && item.cost_usd !== null) {
    return (
      <span title={item.cost_note}>
        <span className="font-medium text-slate-900">{usd(item.cost_usd)}</span>
        <span className="block text-xs text-slate-500">
          {item.cost_kind === "calculado" ? (item.usage_hint ?? "calculado pelo uso") : `≈ ${brl(item.cost_usd * rate)}/mês`}
        </span>
      </span>
    );
  }
  return (
    <span title={item.cost_note} className={cn(badge, label.tone)}>
      {label.text}
    </span>
  );
}

const VERDICT: Record<AzureUsageVerdict, { text: string; tone: string; hint: string }> = {
  sobrando: { text: "Sobrando", tone: tone.info, hint: "Uso baixo nos últimos 7 dias: dá para pensar em um plano menor." },
  bom: { text: "Bom", tone: tone.success, hint: "Uso saudável para o plano." },
  no_limite: { text: "No limite", tone: tone.danger, hint: "Uso alto nos últimos 7 dias: pode precisar de um plano maior." },
  sem_dados: { text: "Sem dados", tone: tone.neutral, hint: "Ainda não há leituras suficientes." },
};

/** Gráfico pequeno do uso (%) nos últimos 7 dias, de 0 a 100, com a média em destaque. */
function UsageCell({ usage }: { usage: AzureUsage | undefined }) {
  if (!usage) return <span className="text-slate-400">–</span>;
  const points = usage.series;
  const width = 96;
  const height = 28;
  const step = points.length > 1 ? width / (points.length - 1) : width;
  const path = points
    .map((v, i) => (v === null ? null : `${i === 0 || points[i - 1] === null ? "M" : "L"}${(i * step).toFixed(1)},${(height - (Math.min(v, 100) / 100) * height).toFixed(1)}`))
    .filter(Boolean)
    .join(" ");
  const verdict = VERDICT[usage.verdict];
  const title = [`${usage.label}, últimos 7 dias`, usage.avg !== null ? `média ${usage.avg}%` : "", usage.p95 !== null ? `p95 ${usage.p95}%` : "", usage.max !== null ? `pico ${usage.max}%` : "", usage.detail, usage.detail2, verdict.hint]
    .filter(Boolean)
    .join(" · ");
  return (
    <div className="flex items-center gap-2" title={title}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Uso de ${usage.label} nos últimos 7 dias`} className="shrink-0 rounded bg-slate-50">
        <line x1="0" x2={width} y1={height * 0.15} y2={height * 0.15} stroke="#fecaca" strokeWidth="0.5" strokeDasharray="2 2" />
        <path d={path} fill="none" stroke="#2563eb" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
      <span className="leading-tight">
        <span className="block text-xs font-medium text-slate-900">{usage.avg !== null ? `${usage.avg}%` : "–"}</span>
        <span className={cn(badge, verdict.tone, "px-1.5 py-0 text-[11px]")}>{verdict.text}</span>
      </span>
    </div>
  );
}

function NoteEditor({ item, onDone }: { item: AzureResource; onDone: () => void }) {
  const queryClient = useQueryClient();
  const [description, setDescription] = useState(item.description ?? "");
  const [owner, setOwner] = useState(item.owner ?? "");
  const save = useMutation({
    mutationFn: () => saveAzureResourceNote({ resource_id: item.id, description, owner }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["azure-resources"] });
      onDone();
    },
  });
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input className={cn(inputClass, "min-w-[18rem] flex-1")} placeholder="Para que serve" aria-label="Para que serve" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={4000} />
      <input className={cn(inputClass, "w-48")} placeholder="Responsável" aria-label="Responsável" value={owner} onChange={(e) => setOwner(e.target.value)} maxLength={200} />
      <button type="button" className={btn.primary} onClick={() => save.mutate()} disabled={save.isPending}>
        Salvar
      </button>
      <button type="button" className={btn.secondary} onClick={onDone} disabled={save.isPending}>
        Cancelar
      </button>
      {save.isError && <span className="text-xs font-medium text-red-600">Não foi possível salvar.</span>}
    </div>
  );
}

function errorText(error: unknown) {
  const detail = (error as { response?: { data?: { detail?: unknown; message?: unknown } } })?.response?.data;
  const text = typeof detail?.detail === "string" ? detail.detail : typeof detail?.message === "string" ? detail.message : "";
  return text || "Não foi possível carregar os serviços do Azure.";
}

export function AzureServicesPage() {
  const [search, setSearch] = useState("");
  const [group, setGroup] = useState("");
  const [kind, setKind] = useState<AzureCostKind | "">("");
  const [onlyNoDescription, setOnlyNoDescription] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const queryClient = useQueryClient();

  const query = useQuery({ queryKey: ["azure-resources"], queryFn: () => getAzureResources(), placeholderData: keepPreviousData, staleTime: 5 * 60_000, retry: false });
  const data = query.data;
  const rate = data?.usd_brl ?? 5.5;
  // O uso (Azure Monitor) demora mais que a lista: carrega à parte e o gráfico aparece quando chegar.
  const usageQuery = useQuery({ queryKey: ["azure-usage"], queryFn: () => getAzureUsage(), enabled: !!data, staleTime: 10 * 60_000, retry: false });
  const usageById = usageQuery.data?.usage ?? {};

  const groups = useMemo(() => Array.from(new Set((data?.items ?? []).map((i) => i.group))).sort(), [data]);
  const items = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (data?.items ?? []).filter((i) => {
      if (group && i.group !== group) return false;
      if (kind && i.cost_kind !== kind) return false;
      if (onlyNoDescription && (i.description ?? "").trim()) return false;
      if (!term) return true;
      return [i.name, i.type_label, i.resource_group, i.plan, i.parent_plan ?? "", i.description ?? "", i.owner ?? "", i.location ?? ""].some((v) => v.toLowerCase().includes(term));
    });
  }, [data, search, group, kind, onlyNoDescription]);

  async function refresh() {
    // "Atualizar" pede ao servidor para reler o Azure (ignora o cache de 30 min) e coloca o resultado na tela.
    setRefreshing(true);
    try {
      queryClient.setQueryData(["azure-resources"], await getAzureResources(true));
      queryClient.setQueryData(["azure-usage"], await getAzureUsage(true));
    } finally {
      setRefreshing(false);
    }
  }

  const summary = data?.summary;
  return (
    <div className="space-y-5">
      <section className={card}>
        <PageHeader
          title="Azure · Serviços"
          description="O que existe na assinatura do Azure, em que plano está e quanto custa por mês. O custo é uma estimativa pela tabela de preços do Azure, não a fatura."
          actions={
            <button type="button" className={btn.secondary} onClick={refresh} disabled={refreshing || query.isFetching}>
              <RefreshCw className={cn("h-4 w-4", (refreshing || query.isFetching) && "animate-spin")} />
              Atualizar
            </button>
          }
        />
      </section>

      {query.isError && <p className={cn(card, "px-5 py-4 text-sm text-red-700")}>{errorText(query.error)}</p>}
      {query.isLoading && <p className={cn(card, "px-5 py-4 text-sm text-slate-500")}>Lendo o Azure e os preços, pode levar alguns segundos…</p>}

      {summary && data && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Kpi label="Custo total estimado por mês" value={usd(summary.total_usd)} hint={`≈ ${brl(summary.total_usd * rate)} por mês (câmbio ${rate.toLocaleString("pt-BR")}) · bancos, hospedagem e demais serviços`} />
            <Kpi label="Recursos" value={summary.resources.toLocaleString("pt-BR")} hint={`${((summary.by_cost_kind.fixo ?? 0) + (summary.by_cost_kind.calculado ?? 0)).toLocaleString("pt-BR")} com custo estimado`} />
            <Kpi label="Sem descrição" value={summary.without_description.toLocaleString("pt-BR")} hint="Preencha para que serve cada recurso" />
            <Kpi label="Sem preço" value={((summary.by_cost_kind.desconhecido ?? 0) + (summary.by_cost_kind.variavel ?? 0)).toLocaleString("pt-BR")} hint="Não entram no total (ex.: cache Redis)" />
          </div>

          <section className={card}>
            <div className="flex flex-wrap items-end gap-x-6 gap-y-3 border-b border-slate-100 px-5 py-4">
              <div className="relative min-w-[16rem] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input className={cn(inputClass, "pl-9")} placeholder="Buscar por nome, grupo, plano, descrição…" aria-label="Buscar" value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Grupo">
                <button type="button" className={filterChip(group === "")} aria-pressed={group === ""} onClick={() => setGroup("")}>
                  Tudo
                </button>
                {groups.map((g) => (
                  <button key={g} type="button" className={filterChip(group === g)} aria-pressed={group === g} onClick={() => setGroup(g)}>
                    {g}
                  </button>
                ))}
              </div>
              <select aria-label="Custo" className={cn(inputClass, "w-48")} value={kind} onChange={(e) => setKind(e.target.value as AzureCostKind | "")}>
                <option value="">Todos os custos</option>
                {(Object.keys(COST_LABEL) as AzureCostKind[]).map((k) => (
                  <option key={k} value={k}>
                    {COST_LABEL[k].text}
                  </option>
                ))}
              </select>
              <button type="button" className={filterChip(onlyNoDescription)} aria-pressed={onlyNoDescription} onClick={() => setOnlyNoDescription((v) => !v)}>
                Só sem descrição
              </button>
            </div>

            <div className={table.wrap}>
              <table className={table.table}>
                <thead className={table.thead}>
                  <tr>
                    <th className={table.th}>Recurso</th>
                    <th className={table.th}>Tipo</th>
                    <th className={table.th}>Plano / nível</th>
                    <th className={table.th}>Grupo de recursos</th>
                    <th className={table.thRight}>Custo por mês</th>
                    <th className={table.th}>Uso (7 dias)</th>
                    <th className={table.th}>Para que serve</th>
                    <th className={table.th} />
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id} className={table.tr}>
                      <td className={table.tdStrong}>
                        <span className={table.truncate} title={item.name}>
                          {item.url ? (
                            <a href={item.url} target="_blank" rel="noreferrer" className="text-blue-700 hover:underline">
                              {item.name}
                            </a>
                          ) : (
                            item.name
                          )}
                        </span>
                        {item.location && <span className="block text-xs font-normal text-slate-500">{item.location}</span>}
                      </td>
                      <td className={table.td}>
                        {item.type_label}
                        {item.apps_count !== null && <span className="block text-xs text-slate-500">{item.apps_count} aplicativo(s)</span>}
                      </td>
                      <td className={table.td}>{item.parent_plan ? <span className="text-slate-500">no plano {item.parent_plan}</span> : item.plan || "–"}</td>
                      <td className={table.tdMuted}>{item.resource_group || "–"}</td>
                      <td className={cn(table.td, "text-right")}>
                        <CostCell item={item} rate={rate} />
                      </td>
                      <td className={table.td}>
                        <UsageCell usage={usageById[item.id]} />
                      </td>
                      <td className={table.td}>
                        {editing === item.id ? (
                          <NoteEditor item={item} onDone={() => setEditing(null)} />
                        ) : item.description ? (
                          <span>
                            {item.description}
                            {item.owner && <span className="block text-xs text-slate-500">Responsável: {item.owner}</span>}
                          </span>
                        ) : (
                          <span className={cn(badge, tone.warning)}>Sem descrição</span>
                        )}
                      </td>
                      <td className={table.tdRight}>
                        {editing !== item.id && (
                          <button type="button" className={btn.icon} aria-label={`Editar descrição de ${item.name}`} onClick={() => setEditing(item.id)}>
                            <Pencil className="h-4 w-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {items.length === 0 && (
                    <tr>
                      <td className={table.tdMuted} colSpan={8}>
                        Nenhum recurso com esse filtro.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
