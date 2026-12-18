import comeceAqui from "./padrao-ppi/guia/00-comece-aqui.md?raw";
import comoAlterar from "./padrao-ppi/guia/como-alterar.md?raw";
import ppiCodigo from "./padrao-ppi/guia/ppi-codigo.md?raw";
import ppiCommit from "./padrao-ppi/guia/ppi-commit.md?raw";
import ppiDocumentacao from "./padrao-ppi/guia/ppi-documentacao.md?raw";
import ppiEntrega from "./padrao-ppi/guia/ppi-entrega.md?raw";
import ppiManual from "./padrao-ppi/guia/ppi-manual.md?raw";
import ppiPadrao from "./padrao-ppi/guia/ppi-padrao.md?raw";
import ppiProjeto from "./padrao-ppi/guia/ppi-projeto.md?raw";
import ppiTask from "./padrao-ppi/guia/ppi-task.md?raw";
import guiaCompleto from "./padrao-ppi/GUIA-COMPLETO.md?raw";

// Skills publicadas no Regente. Cadastro fixo no código (poucas skills): cada documento é o arquivo .md original,
// copiado sem alteração para a pasta da skill, e a tela mostra o texto inteiro.
//
// Fonte oficial para manter a tela atualizada (repositório `ppi-padrao`, Azure DevOps): páginas em docs/guia/*.md,
// guia completo em docs/GUIA-COMPLETO.md (gerado por docs/montar_guia.py, não se edita à mão), versão em
// plugin/.claude-plugin/plugin.json (campo "version") e histórico em CHANGELOG.md. Ao atualizar, copie os arquivos
// para src/content/skills/padrao-ppi/ e ajuste `version` e `guideVersion` abaixo.

export type SkillDoc = {
  id: string;
  title: string;
  fileName: string;
  content: string;
};

export type SkillMember = {
  /** Mesmo id do documento (ex.: "ppi-task"). */
  docId: string;
  name: string;
  title: string;
  summary: string;
};

export type Skill = {
  slug: string;
  name: string;
  technicalName: string;
  /** Versão do plugin (plugin.json). */
  version: string;
  /** Versão e data do guia (primeira linha do 00-comece-aqui.md). Atualizar junto com os arquivos. */
  guideVersion: string;
  summary: string;
  where: string[];
  installCommands: string[];
  updateCommand: string;
  afterInstall: string;
  sourceUrl: string;
  /** Página que abre pelo botão "Abrir guia". */
  startDocId: string;
  fullGuideDocId: string;
  howToChangeDocId: string;
  skills: SkillMember[];
  docs: SkillDoc[];
};

const SKILL_PPI_DOCS: SkillDoc[] = [
  { id: "comece-aqui", title: "Comece aqui", fileName: "00-comece-aqui.md", content: comeceAqui },
  { id: "guia-completo", title: "Guia completo", fileName: "GUIA-COMPLETO.md", content: guiaCompleto },
  { id: "como-alterar", title: "Como alterar", fileName: "como-alterar.md", content: comoAlterar },
  { id: "ppi-padrao", title: "ppi-padrao", fileName: "ppi-padrao.md", content: ppiPadrao },
  { id: "ppi-projeto", title: "ppi-projeto", fileName: "ppi-projeto.md", content: ppiProjeto },
  { id: "ppi-task", title: "ppi-task", fileName: "ppi-task.md", content: ppiTask },
  { id: "ppi-commit", title: "ppi-commit", fileName: "ppi-commit.md", content: ppiCommit },
  { id: "ppi-codigo", title: "ppi-codigo", fileName: "ppi-codigo.md", content: ppiCodigo },
  { id: "ppi-documentacao", title: "ppi-documentacao", fileName: "ppi-documentacao.md", content: ppiDocumentacao },
  { id: "ppi-manual", title: "ppi-manual", fileName: "ppi-manual.md", content: ppiManual },
  { id: "ppi-entrega", title: "ppi-entrega", fileName: "ppi-entrega.md", content: ppiEntrega },
];

export const SKILLS: Skill[] = [
  {
    slug: "padrao-ppi",
    name: "Padrão PPI",
    technicalName: "ppi-padrao",
    version: "0.2.0",
    guideVersion: "2.0 (18/12/2026)",
    summary:
      "Faz o Claude Code seguir a Norma PPI sozinho em todo projeto do time: Task e commit no padrão, código e documentação, trava de segredo e lembrete do que falta antes da entrega.",
    where: ["Regente", "Esteira"],
    installCommands: [
      'claude plugin marketplace add "https://alzgraos@dev.azure.com/alzgraos/PPI%20-%20ALZ%20Gr%C3%A3os/_git/ppi-padrao"',
      "claude plugin install ppi-padrao@ppi --scope user",
    ],
    updateCommand: "claude plugin marketplace update ppi",
    afterInstall: "Depois de instalar ou atualizar, reabra as sessões do Claude Code.",
    sourceUrl: "https://dev.azure.com/alzgraos/PPI%20-%20ALZ%20Gr%C3%A3os/_git/ppi-padrao",
    startDocId: "comece-aqui",
    fullGuideDocId: "guia-completo",
    howToChangeDocId: "como-alterar",
    skills: [
      { docId: "ppi-padrao", name: "ppi-padrao", title: "Índice do padrão", summary: "O que é o Padrão PPI e qual skill usar." },
      { docId: "ppi-projeto", name: "ppi-projeto", title: "Projeto novo e nomes", summary: "Tipo, faixa, código, nomes derivados e estrutura (ppi novo)." },
      { docId: "ppi-task", name: "ppi-task", title: "Task e tempo", summary: "Cinco blocos, horas, estimativa sem IA, Feito:, TEMPO e ganho com IA." },
      { docId: "ppi-commit", name: "ppi-commit", title: "Commit e PR", summary: "Branch, mensagem de quatro blocos, push, PR e trava." },
      { docId: "ppi-codigo", name: "ppi-codigo", title: "Código documentado", summary: "Padrão de código por linguagem." },
      { docId: "ppi-documentacao", name: "ppi-documentacao", title: "Documentação técnica", summary: "LEIAME, solucao, operacao e estado." },
      { docId: "ppi-manual", name: "ppi-manual", title: "Manual do usuário", summary: "Manual em PDF e tutorial na tela." },
      { docId: "ppi-entrega", name: "ppi-entrega", title: "Entrega e publicação", summary: "Validação por agentes, revisão, homologação, publicação e portões." },
    ],
    docs: SKILL_PPI_DOCS,
  },
];

export function findSkill(slug: string | undefined) {
  return SKILLS.find((skill) => skill.slug === slug);
}

/** Rota de uma página da skill. */
export function skillDocPath(skill: Skill, docId: string) {
  return `/ai/skills/${skill.slug}/${docId}`;
}

/** Links "ppi-task.md" dentro dos textos viram a rota da página correspondente. */
export function skillDocLinks(skill: Skill): Record<string, string> {
  const links: Record<string, string> = {};
  for (const doc of skill.docs) links[doc.fileName] = skillDocPath(skill, doc.id);
  links["00-comece-aqui.md"] = skillDocPath(skill, "comece-aqui");
  return links;
}
