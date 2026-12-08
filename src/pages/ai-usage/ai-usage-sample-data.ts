// DADOS DE EXEMPLO da tela "AI Usage". Nada aqui vem da telemetria do Claude Code ainda.
// Quando a integração estiver ligada (docs/INTEGRACAO_TELEMETRIA_CLAUDE.md, no backend), esta fonte é trocada
// por chamadas à API e a tela deixa de mostrar o aviso de exemplo. Valores em milhões de tokens (mi).

export const PERSON_IDS = ["daniel", "charles", "danilo", "augusto", "fernando"] as const;
export type PersonId = (typeof PERSON_IDS)[number];

export type Bucket = "fixed" | "explore" | "repeat" | "pause" | "retry" | "work";

export const BUCKETS: Array<{
  key: Bucket;
  label: string;
  need: "necessary" | "reducible" | "avoidable" | "productive";
  how: string;
  color: string;
}> = [
  { key: "fixed", label: "Carga fixa da sessão", need: "necessary", how: "Primeira chamada de cada sessão: instruções, ferramentas e contexto do projeto.", color: "#2563eb" },
  { key: "explore", label: "Exploração do projeto", need: "reducible", how: "Read, Glob e Grep no começo da sessão. Necessário até certo ponto; acima da mediana do projeto, dá para reduzir.", color: "#7c3aed" },
  { key: "repeat", label: "Mesmo arquivo lido de novo", need: "avoidable", how: "O mesmo arquivo lido várias vezes na sessão ou em sessões seguidas.", color: "#ea580c" },
  { key: "pause", label: "Cache recriado após pausa", need: "avoidable", how: "Pausa acima de 5 minutos na mesma tarefa: o contexto expirou e foi criado de novo.", color: "#d97706" },
  { key: "retry", label: "Retentativas e erros", need: "avoidable", how: "Chamadas que falharam e foram refeitas.", color: "#db2777" },
  { key: "work", label: "Trabalho (raciocínio, edição, saída)", need: "productive", how: "Chamadas que geraram resposta, código e commits.", color: "#059669" },
];

export type Person = {
  id: PersonId;
  name: string;
  // Divisão dos tokens da pessoa pelos tipos acima (soma 1).
  split: Record<Bucket, number>;
  // Parte da exploração acima da mediana do projeto (a que dá para reduzir).
  reducibleOfExplore: number;
  sessions: number;
  newSessionPct: number;
  avgContextK: number;
  commits: number;
  cacheReadPct: number;
  weekly: [number, number, number, number];
  limitHits: number;
  models: { opus: number; sonnet: number; haiku: number };
};

export const PEOPLE: Person[] = [
  { id: "daniel", name: "Daniel", split: { fixed: 0.15, explore: 0.13, repeat: 0.03, pause: 0.07, retry: 0.02, work: 0.6 }, reducibleOfExplore: 0.2, sessions: 38, newSessionPct: 12, avgContextK: 88, commits: 26, cacheReadPct: 91, weekly: [9, 10, 11, 12], limitHits: 1, models: { opus: 0.7, sonnet: 0.22, haiku: 0.08 } },
  { id: "charles", name: "Charles", split: { fixed: 0.15, explore: 0.32, repeat: 0.11, pause: 0.13, retry: 0.04, work: 0.25 }, reducibleOfExplore: 0.6, sessions: 36, newSessionPct: 46, avgContextK: 162, commits: 22, cacheReadPct: 81, weekly: [10, 12, 14, 15], limitHits: 2, models: { opus: 0.82, sonnet: 0.14, haiku: 0.04 } },
  { id: "danilo", name: "Danilo", split: { fixed: 0.15, explore: 0.2, repeat: 0.07, pause: 0.17, retry: 0.04, work: 0.37 }, reducibleOfExplore: 0.3, sessions: 41, newSessionPct: 22, avgContextK: 74, commits: 24, cacheReadPct: 89, weekly: [10, 10, 11, 10], limitHits: 0, models: { opus: 0.6, sonnet: 0.3, haiku: 0.1 } },
  { id: "augusto", name: "Augusto", split: { fixed: 0.17, explore: 0.31, repeat: 0.1, pause: 0.12, retry: 0.05, work: 0.25 }, reducibleOfExplore: 0.65, sessions: 22, newSessionPct: 81, avgContextK: 118, commits: 18, cacheReadPct: 69, weekly: [8, 9, 11, 9], limitHits: 3, models: { opus: 0.66, sonnet: 0.26, haiku: 0.08 } },
  { id: "fernando", name: "Fernando", split: { fixed: 0.19, explore: 0.12, repeat: 0.03, pause: 0.06, retry: 0.03, work: 0.57 }, reducibleOfExplore: 0.1, sessions: 28, newSessionPct: 9, avgContextK: 61, commits: 13, cacheReadPct: 93, weekly: [3, 4, 4, 4], limitHits: 0, models: { opus: 0.5, sonnet: 0.3, haiku: 0.2 } },
];

export type Project = {
  name: string;
  // Tokens (mi) de cada pessoa neste projeto, na ordem de PERSON_IDS.
  byPerson: [number, number, number, number, number];
  // Releitura típica (%) do projeto na equipe: a mediana usada como referência.
  medianRereadPct: number;
  rereadPct: number;
  noProject?: boolean;
};

export const PROJECTS: Project[] = [
  { name: "Controle de salas", byPerson: [6, 26, 3, 3, 3], medianRereadPct: 40, rereadPct: 61 },
  { name: "orkaflow-backend", byPerson: [18, 5, 8, 2, 5], medianRereadPct: 38, rereadPct: 36 },
  { name: "orkaflow-frontend", byPerson: [8, 9, 9, 3, 2], medianRereadPct: 42, rereadPct: 43 },
  { name: "Portal FOB", byPerson: [1, 1, 1, 20, 1], medianRereadPct: 36, rereadPct: 56 },
  { name: "orkaflow-worker", byPerson: [3, 1, 12, 1, 1], medianRereadPct: 35, rereadPct: 34 },
  { name: "Sem projeto identificado", byPerson: [6, 9, 8, 8, 3], medianRereadPct: 0, rereadPct: 0, noProject: true },
];

export const REPEATED_FILES = [
  { path: "portal/models/viagem.py", reads: 23, kb: 84 },
  { path: "portal/services/lancamento.py", reads: 19, kb: 61 },
  { path: "portal/api/rotas.py", reads: 17, kb: 48 },
];

export const MODEL_EFFORT_NOTE = "Esforço alto em 54% das chamadas de Opus. 19% delas tiveram resposta curta.";

export const OTHER_DATA = [
  "Tempo ativo: pessoa e IA",
  "Linhas aceitas e removidas",
  "Commits e pull requests",
  "Edições aceitas e rejeitadas, por linguagem",
  "Decisões de permissão por ferramenta",
  "Ferramentas mais usadas e tempo de cada uma",
  "Compactações: tokens antes e depois",
  "Tempo até a primeira palavra",
  "Modo rápido",
  "Plugins, skills e servidores MCP",
  "Onde foi usado: terminal, VS Code, desktop",
  "Versão do Claude Code",
  "Tamanho dos pedidos e das respostas",
  "Horário de trabalho",
];
