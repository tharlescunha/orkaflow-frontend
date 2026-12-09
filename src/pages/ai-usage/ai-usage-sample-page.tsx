import { useMemo, useState, type ReactNode } from "react";
import { Info, Sparkles } from "lucide-react";

import { PageHeader } from "@/components/common/page-header";
import { badge, card, cardBody, cardHeader, cardTitle, filterChip, select, table, tone } from "@/lib/ui";
import { cn } from "@/lib/utils";
import {
  BUCKETS,
  MODEL_EFFORT_NOTE,
  OTHER_DATA,
  PEOPLE,
  PERSON_IDS,
  PROJECTS,
  REPEATED_FILES,
  type Bucket,
  type Person,
  type PersonId,
} from "./ai-usage-sample-data";

/**
 * AI Usage: consumo do Claude Code pela equipe, em tokens (o plano é fixo, então custo em dinheiro não entra).
 * Responde três perguntas: quanto cada pessoa e cada projeto consome, quanto disso é releitura do projeto
 * e quanto dessa releitura dá para reduzir. Hoje usa DADOS DE EXEMPLO (ai-usage-sample-data.ts).
 */

const NEED_LABEL = { necessary: "Necessário", reducible: "Reduzível", avoidable: "Evitável", productive: "Produtivo" } as const;
const NEED_TONE = { necessary: tone.neutral, reducible: tone.warning, avoidable: tone.danger, productive: tone.success } as const;
const REREAD_FACTOR = 1.5; // acima de 1,5 vez a mediana do projeto = releitura reduzível

const PERIODS = ["7 dias", "30 dias", "90 dias"] as const;

function mi(value: number) {
  return `${value.toLocaleString("pt-BR", { maximumFractionDigits: value >= 10 ? 0 : 1 })} mi`;
}
function pct(value: number) {
  return `${Math.round(value * 100)}%`;
}

type PersonStats = Person & {
  tokens: number;
  parts: Record<Bucket, number>;
  reread: number; // carga fixa + exploração + arquivo repetido
  rereadPct: number;
  avoidable: number;
  reducible: number;
  saving: number;
  perSession: number;
  perCommit: number;
};

function buildStats(): PersonStats[] {
  return PEOPLE.map((p, index) => {
    const tokens = PROJECTS.reduce((sum, project) => sum + project.byPerson[index], 0);
    const parts = Object.fromEntries(BUCKETS.map((b) => [b.key, tokens * p.split[b.key]])) as Record<Bucket, number>;
    const reread = parts.fixed + parts.explore + parts.repeat;
    const avoidable = parts.repeat + parts.pause + parts.retry;
    const reducible = parts.explore * p.reducibleOfExplore;
    return {
      ...p,
      tokens,
      parts,
      reread,
      rereadPct: reread / tokens,
      avoidable,
      reducible,
      saving: avoidable + reducible,
      perSession: tokens / p.sessions,
      perCommit: tokens / p.commits,
    };
  }).sort((a, b) => b.tokens - a.tokens);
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

function NeedTag({ need }: { need: keyof typeof NEED_LABEL }) {
  return <span className={cn(badge, NEED_TONE[need])}>{NEED_LABEL[need]}</span>;
}

function SplitBar({ stats }: { stats: PersonStats }) {
  return (
    <div className="flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full bg-slate-100" title="Releitura (laranja) e trabalho (verde)">
      <div style={{ width: `${stats.rereadPct * 100}%`, background: "#ea580c" }} />
      <div style={{ width: `${stats.split.work * 100}%`, background: "#059669" }} />
      <div className="flex-1" />
    </div>
  );
}

function readingOf(p: PersonStats): { text: string; tone: string } {
  if (p.rereadPct >= 0.55) return { text: "Releitura muito alta", tone: tone.danger };
  if (p.parts.pause / p.tokens >= 0.15) return { text: "Pausas longas", tone: tone.warning };
  if (p.rereadPct >= 0.4) return { text: "Releitura alta", tone: tone.warning };
  if (p.split.work >= 0.55) return { text: "Bem aproveitado", tone: tone.success };
  return { text: "Dentro do esperado", tone: tone.neutral };
}

export function AiUsageSamplePage({ onExit }: { onExit?: () => void }) {
  const [period, setPeriod] = useState<(typeof PERIODS)[number]>("30 dias");
  const [personId, setPersonId] = useState<PersonId>("augusto");
  const stats = useMemo(() => buildStats(), []);
  const selected = stats.find((p) => p.id === personId) ?? stats[0];

  const total = stats.reduce((sum, p) => sum + p.tokens, 0);
  const sum = (key: Bucket) => stats.reduce((s, p) => s + p.parts[key], 0);
  const teamReread = sum("fixed") + sum("explore") + sum("repeat");
  const teamReducible = stats.reduce((s, p) => s + p.reducible, 0);
  const teamAvoidable = stats.reduce((s, p) => s + p.avoidable, 0);
  const sessions = stats.reduce((s, p) => s + p.sessions, 0);
  const newSessions = stats.reduce((s, p) => s + p.sessions * (p.newSessionPct / 100), 0);

  const projects = PROJECTS.map((project) => ({ ...project, tokens: project.byPerson.reduce((a, b) => a + b, 0) }));
  const idx = (id: PersonId) => PERSON_IDS.indexOf(id);
  const orderedPeople = [...PEOPLE].sort((a, b) => stats.findIndex((s) => s.id === a.id) - stats.findIndex((s) => s.id === b.id));

  return (
    <div className="space-y-5">
      <section className={card}>
        <PageHeader
          title="AI usage"
          description="Consumo do Claude Code pela equipe, em tokens. Onde está a releitura do projeto e quanto dela dá para reduzir."
          actions={
            <>
              <select className={cn(select, "h-9 w-auto min-w-[150px]")} defaultValue="performance" aria-label="Setor">
                <option value="performance">Performance</option>
                <option value="all">Todos os setores</option>
              </select>
              <div className="flex items-center gap-1.5" role="group" aria-label="Período">
                {PERIODS.map((p) => (
                  <button key={p} type="button" aria-pressed={period === p} className={filterChip(period === p)} onClick={() => setPeriod(p)}>
                    {p}
                  </button>
                ))}
              </div>
            </>
          }
        />
        <div className="flex items-start gap-2 border-b border-amber-200 bg-amber-50 px-5 py-2.5 text-sm text-amber-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            <span className="font-medium">Dados de exemplo.</span> Os números abaixo são inventados e mostram como a tela pode ficar quando a divisão do consumo estiver completa;
            o período escolhido ({period}) não filtra nada.
          </p>
          {onExit && (
            <button type="button" className="ml-auto shrink-0 rounded-md border border-amber-300 bg-white px-2.5 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100" onClick={onExit}>
              Voltar aos dados reais
            </button>
          )}
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Kpi label="Tokens totais" value={mi(total)} hint="entrada, saída e cache" />
        <Kpi label="Releitura de projeto" value={pct(teamReread / total)} hint={`${mi(teamReread)} do total`} />
        <Kpi label="Economia possível" value={mi(teamAvoidable + teamReducible)} hint={`${pct((teamAvoidable + teamReducible) / total)} do total`} />
        <Kpi label="Tokens por sessão" value={mi(total / sessions)} hint={`${sessions} sessões`} />
        <Kpi label="Sessões novas" value={pct(newSessions / sessions)} hint="abriram sem retomar" />
      </div>

      <Section title="Para onde vão os tokens" aside="Equipe, tipos de consumo">
        <div className={cardBody}>
          <div className="flex h-4 w-full gap-0.5 overflow-hidden rounded-full bg-slate-100">
            {BUCKETS.map((b) => (
              <div key={b.key} title={`${b.label}: ${mi(sum(b.key))}`} style={{ width: `${(sum(b.key) / total) * 100}%`, background: b.color }} />
            ))}
          </div>
          <div className={cn(table.wrap, "mt-4")}>
            <table className={table.table}>
              <thead className={table.thead}>
                <tr>
                  <th className={table.th}>Tipo</th>
                  <th className={table.thRight}>Tokens</th>
                  <th className={table.thRight}>Parte</th>
                  <th className={table.th}>É preciso?</th>
                  <th className={table.th}>Como o Regente identifica</th>
                </tr>
              </thead>
              <tbody>
                {BUCKETS.map((b) => (
                  <tr key={b.key} className={table.tr}>
                    <td className={table.tdStrong}>
                      <span className="mr-2 inline-block h-2.5 w-2.5 rounded-sm align-middle" style={{ background: b.color }} />
                      {b.label}
                    </td>
                    <td className={cn(table.td, "text-right")}>{mi(sum(b.key))}</td>
                    <td className={cn(table.td, "text-right")}>{pct(sum(b.key) / total)}</td>
                    <td className={table.td}>
                      <NeedTag need={b.need} />
                    </td>
                    <td className={table.tdMuted}>{b.how}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Releitura de projeto = carga fixa + exploração + arquivo lido de novo. Reler não é desperdício por si: o Claude não lembra da sessão anterior. O que se reduz é o que passa
            da mediana da equipe no mesmo projeto ({REREAD_FACTOR}× ou mais) e o que se repete sem necessidade.
          </p>
        </div>
      </Section>

      <Section title="Pessoas, ordenadas por consumo" aside="Barra: releitura (laranja) e trabalho (verde). Clique numa pessoa para ver o detalhe.">
        <div className={table.wrap}>
          <table className={table.table}>
            <thead className={table.thead}>
              <tr>
                <th className={table.th}>Pessoa</th>
                <th className={cn(table.th, "min-w-[200px]")}>Tokens</th>
                <th className={table.thRight}>Releitura</th>
                <th className={table.thRight}>Por sessão</th>
                <th className={table.thRight}>Sessão nova</th>
                <th className={table.thRight}>Contexto médio</th>
                <th className={table.thRight}>Tokens/commit</th>
                <th className={table.th}>Leitura do consumo</th>
              </tr>
            </thead>
            <tbody>
              {stats.map((p) => {
                const reading = readingOf(p);
                return (
                  <tr key={p.id} className={cn(table.trClickable, p.id === personId && "bg-blue-50/60")} onClick={() => setPersonId(p.id)}>
                    <td className={table.tdStrong}>{p.name}</td>
                    <td className={table.td}>
                      <SplitBar stats={p} />
                      <span className="text-xs text-slate-500">{mi(p.tokens)}</span>
                    </td>
                    <td className={cn(table.td, "text-right", p.rereadPct >= 0.55 && "font-medium text-red-600")}>{pct(p.rereadPct)}</td>
                    <td className={cn(table.td, "text-right")}>{mi(p.perSession)}</td>
                    <td className={cn(table.td, "text-right", p.newSessionPct >= 60 && "font-medium text-red-600")}>{p.newSessionPct}%</td>
                    <td className={cn(table.td, "text-right")}>{p.avgContextK} mil</td>
                    <td className={cn(table.td, "text-right")}>{mi(p.perCommit)}</td>
                    <td className={table.td}>
                      <span className={cn(badge, reading.tone)}>{reading.text}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Consumo por projeto e rateio" aside="Participação de cada pessoa nos tokens do projeto">
        <div className={table.wrap}>
          <table className={table.table}>
            <thead className={table.thead}>
              <tr>
                <th className={table.th}>Projeto</th>
                <th className={table.thRight}>Tokens</th>
                <th className={table.thRight}>Fatia</th>
                {orderedPeople.map((p) => (
                  <th key={p.id} className={cn(table.thRight)}>
                    {p.name}
                  </th>
                ))}
                <th className={table.thRight}>Releitura</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((project) => (
                <tr key={project.name} className={table.tr}>
                  <td className={table.tdStrong}>{project.name}</td>
                  <td className={cn(table.td, "text-right")}>{mi(project.tokens)}</td>
                  <td className={cn(table.td, "text-right")}>{pct(project.tokens / total)}</td>
                  {orderedPeople.map((p) => {
                    const share = project.byPerson[idx(p.id)] / project.tokens;
                    return (
                      <td key={p.id} className={cn(table.td, "text-right")}>
                        <span className={cn("inline-block min-w-[44px] rounded-md px-1.5 py-0.5 text-center text-xs", share >= 0.5 && "font-semibold text-blue-900")} style={{ background: `rgba(37,99,235,${Math.min(share, 0.7) * 0.6})` }}>
                          {pct(share)}
                        </span>
                      </td>
                    );
                  })}
                  <td className={cn(table.td, "text-right")}>
                    {project.noProject ? (
                      <span className="text-xs text-slate-400">–</span>
                    ) : (
                      <span className={cn(badge, project.rereadPct >= project.medianRereadPct * REREAD_FACTOR ? tone.danger : project.rereadPct > project.medianRereadPct * 1.2 ? tone.warning : tone.success)}>{project.rereadPct}%</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
          "Sem projeto identificado" é pasta sem repositório git ou sem remoto. Dá para ligar essas pastas a um projeto no cadastro do Regente, para o rateio não perder essa parte.
        </p>
      </Section>

      <Section title="Consumo por modelo" aside="Cada modelo pesa diferente no limite do plano">
        <div className={table.wrap}>
          <table className={table.table}>
            <thead className={table.thead}>
              <tr>
                <th className={table.th}>Modelo</th>
                <th className={cn(table.th, "min-w-[220px]")}>Tokens</th>
                <th className={table.thRight}>Fatia</th>
                <th className={table.th}>Observação</th>
              </tr>
            </thead>
            <tbody>
              {(["opus", "sonnet", "haiku"] as const).map((model) => {
                const tokens = stats.reduce((s, p) => s + p.tokens * p.models[model], 0);
                return (
                  <tr key={model} className={table.tr}>
                    <td className={table.tdStrong}>{model === "opus" ? "Opus" : model === "sonnet" ? "Sonnet" : "Haiku"}</td>
                    <td className={table.td}>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div className="h-full bg-blue-600" style={{ width: `${(tokens / total) * 100}%` }} />
                      </div>
                      <span className="text-xs text-slate-500">{mi(tokens)}</span>
                    </td>
                    <td className={cn(table.td, "text-right")}>{pct(tokens / total)}</td>
                    <td className={table.tdMuted}>{model === "opus" ? MODEL_EFFORT_NOTE : model === "sonnet" ? "Usado sobretudo por subagentes." : "Tarefas auxiliares."}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Section>

      <PersonDetail person={selected} />

      <Section title="Outros dados que a telemetria entrega">
        <div className={cn(cardBody, "flex flex-wrap gap-2")}>
          {OTHER_DATA.map((item) => (
            <span key={item} className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-700">
              {item}
            </span>
          ))}
        </div>
      </Section>
    </div>
  );
}

function PersonDetail({ person }: { person: PersonStats }) {
  const projectsOf = PROJECTS.map((project) => {
    const tokens = project.byPerson[PERSON_IDS.indexOf(person.id)];
    // Exemplo: a releitura sobe mais nos projetos em que a pessoa concentra o consumo.
    const concentration = tokens / person.tokens;
    const ratio = project.noProject ? 0 : (person.rereadPct / 0.38) * (0.75 + 0.5 * concentration);
    const reread = project.noProject ? 0 : Math.round(project.medianRereadPct * ratio);
    return { project, tokens, reread, ratio };
  })
    .filter((row) => row.tokens >= 2)
    .sort((a, b) => b.tokens - a.tokens);

  const afterAvoidable = person.tokens - person.avoidable;
  const afterBoth = afterAvoidable - person.reducible;
  const scale = person.rereadPct / 0.58;
  const maxWeek = Math.max(...person.weekly);

  return (
    <Section
      title={`${person.name}: detalhe`}
      aside={
        person.limitHits > 0 ? (
          <span className={cn(badge, tone.warning)}>Bateu o limite {person.limitHits} {person.limitHits === 1 ? "vez" : "vezes"}</span>
        ) : (
          <span className={cn(badge, tone.success)}>Não bateu o limite</span>
        )
      }
    >
      <div className={cn(cardBody, "space-y-6")}>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <Kpi label="Tokens" value={mi(person.tokens)} />
          <Kpi label="Releitura" value={pct(person.rereadPct)} hint="mediana da equipe: 40%" />
          <Kpi label="Economia possível" value={mi(person.saving)} hint={`${pct(person.saving / person.tokens)} do consumo`} />
          <Kpi label="Sessões novas" value={`${person.newSessionPct}%`} hint={`${person.sessions} sessões`} />
          <Kpi label="Tokens por commit" value={mi(person.perCommit)} hint={`${person.commits} commits`} />
        </div>

        <div>
          <h3 className="mb-2 text-sm font-semibold text-slate-700">Releitura por projeto, contra a mediana da equipe</h3>
          <div className={table.wrap}>
            <table className={table.table}>
              <thead className={table.thead}>
                <tr>
                  <th className={table.th}>Projeto</th>
                  <th className={table.thRight}>Tokens</th>
                  <th className={table.thRight}>Releitura</th>
                  <th className={table.thRight}>Mediana</th>
                  <th className={table.th}>Leitura</th>
                </tr>
              </thead>
              <tbody>
                {projectsOf.map(({ project, tokens, reread, ratio }) => (
                  <tr key={project.name} className={table.tr}>
                    <td className={table.tdStrong}>{project.name}</td>
                    <td className={cn(table.td, "text-right")}>{mi(tokens)}</td>
                    <td className={cn(table.td, "text-right")}>{project.noProject ? "–" : `${reread}%`}</td>
                    <td className={cn(table.td, "text-right")}>{project.noProject ? "–" : `${project.medianRereadPct}%`}</td>
                    <td className={table.td}>
                      {project.noProject ? (
                        <span className={cn(badge, tone.neutral)}>Sem referência</span>
                      ) : ratio >= REREAD_FACTOR ? (
                        <span className={cn(badge, tone.danger)}>{ratio.toFixed(1).replace(".", ",")}× a mediana</span>
                      ) : (
                        <span className={cn(badge, tone.success)}>Normal</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-slate-700">Arquivos lidos repetidamente</h3>
            <span className={cn(badge, tone.neutral)}>Exige a opção de detalhes das ferramentas na telemetria</span>
          </div>
          <div className={table.wrap}>
            <table className={table.table}>
              <thead className={table.thead}>
                <tr>
                  <th className={table.th}>Arquivo</th>
                  <th className={table.thRight}>Leituras</th>
                  <th className={table.thRight}>Tamanho</th>
                </tr>
              </thead>
              <tbody>
                {REPEATED_FILES.map((file) => (
                  <tr key={file.path} className={table.tr}>
                    <td className={table.tdStrong}>{file.path}</td>
                    <td className={cn(table.td, "text-right")}>{Math.max(2, Math.round(file.reads * scale))}</td>
                    <td className={cn(table.td, "text-right")}>{file.kb} KB</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-slate-500">Sem essa opção o Regente vê o tamanho do que foi lido, mas não quais arquivos. A opção também envia caminhos de pasta, que são sensíveis.</p>
        </div>

        <div>
          <h3 className="mb-2 text-sm font-semibold text-slate-700">Aumentar o plano ou reduzir o consumo?</h3>
          <div className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {person.weekly.map((value, week) => (
              <div key={week} className="rounded-lg bg-slate-50 px-3 py-2">
                <p className="text-xs text-slate-500">Semana {week + 1}</p>
                <p className="text-lg font-semibold text-slate-900">{mi(value)}</p>
                <div className="mt-1 h-1.5 rounded-full bg-slate-200">
                  <div className="h-full rounded-full bg-blue-600" style={{ width: `${(value / maxWeek) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
          <div className={table.wrap}>
            <table className={table.table}>
              <thead className={table.thead}>
                <tr>
                  <th className={table.th}>Cenário</th>
                  <th className={table.thRight}>Consumo</th>
                  <th className={table.th}>O que muda</th>
                </tr>
              </thead>
              <tbody>
                <tr className={table.tr}>
                  <td className={table.tdStrong}>Hoje</td>
                  <td className={cn(table.td, "text-right")}>{mi(person.tokens)}</td>
                  <td className={table.tdMuted}>{person.limitHits > 0 ? `Bateu o limite ${person.limitHits} ${person.limitHits === 1 ? "vez" : "vezes"} no período.` : "Dentro do limite."}</td>
                </tr>
                <tr className={table.tr}>
                  <td className={table.tdStrong}>Reduzindo só o evitável</td>
                  <td className={cn(table.td, "text-right")}>{mi(afterAvoidable)}</td>
                  <td className={table.tdMuted}>Corta {mi(person.avoidable)}: cache após pausa, arquivo repetido e retentativas.</td>
                </tr>
                <tr className={table.tr}>
                  <td className={table.tdStrong}>Reduzindo também o reduzível</td>
                  <td className={cn(table.td, "text-right")}>{mi(afterBoth)}</td>
                  <td className={table.tdMuted}>Corta mais {mi(person.reducible)} com arquivo de contexto do projeto e sessões retomadas.</td>
                </tr>
                <tr className={table.tr}>
                  <td className={table.tdStrong}>Plano maior</td>
                  <td className={cn(table.td, "text-right")}>{mi(person.tokens)}</td>
                  <td className={table.tdMuted}>Resolve o limite sem mudar o hábito.</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2.5 text-sm text-blue-900">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              {person.limitHits === 0
                ? `${person.name} não bateu o limite. Nada a decidir sobre o plano agora.`
                : person.saving / person.tokens >= 0.25
                  ? `Reduzir antes de aumentar: o consumo cai ${pct(person.saving / person.tokens)}, o que já cobre o limite atingido. Se continuar batendo o limite em 30 dias com a releitura normalizada, o argumento para o plano maior fica documentado.`
                  : `A economia possível é só ${pct(person.saving / person.tokens)}. O consumo é útil e bate no limite: o argumento para o plano maior está nos números acima.`}
            </p>
          </div>
        </div>
      </div>
    </Section>
  );
}
