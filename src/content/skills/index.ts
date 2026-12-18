import guiaCompletoPpi from "./padrao-ppi/GUIA-COMPLETO.md?raw";

// Skills publicadas no Regente. Cadastro fixo no código (poucas skills): cada documento é o arquivo .md
// original, copiado sem alteração para a pasta da skill, e a tela mostra o texto inteiro.

export type SkillDoc = {
  id: string;
  title: string;
  fileName: string;
  content: string;
};

export type Skill = {
  slug: string;
  name: string;
  technicalName: string;
  version: string;
  summary: string;
  where: string[];
  docs: SkillDoc[];
};

export const SKILLS: Skill[] = [
  {
    slug: "padrao-ppi",
    name: "Padrão PPI",
    technicalName: "ppi-padrao",
    version: "0.1.2",
    summary:
      "Faz o Claude Code seguir a Norma PPI sozinho em todo projeto do time: Task e commit no padrão, código e documentação, trava de segredo e lembrete do que falta antes da entrega.",
    where: ["Regente", "Esteira"],
    docs: [{ id: "guia-completo", title: "Guia completo da skill", fileName: "GUIA-COMPLETO.md", content: guiaCompletoPpi }],
  },
];

export function findSkill(slug: string | undefined) {
  return SKILLS.find((skill) => skill.slug === slug);
}
