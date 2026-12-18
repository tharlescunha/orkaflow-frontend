import { BookOpen, ChevronRight, ExternalLink, FileText, Puzzle, Wrench } from "lucide-react";
import { Link } from "react-router-dom";

import { CopyButton } from "@/components/common/copy-button";
import { PageHeader } from "@/components/common/page-header";
import { SKILLS, skillDocPath, type Skill } from "@/content/skills";
import { badge, btn, card, tone } from "@/lib/ui";
import { cn } from "@/lib/utils";

function Command({ text }: { text: string }) {
  return (
    <div className="flex items-start gap-2 rounded-lg bg-slate-950 px-3 py-2">
      <code className="min-w-0 flex-1 break-all font-mono text-xs leading-relaxed text-slate-100">{text}</code>
      <CopyButton text={text} className="shrink-0 border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 hover:text-white" />
    </div>
  );
}

function SkillCard({ skill }: { skill: Skill }) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-start gap-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
          <Puzzle className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold text-slate-900">{skill.name}</h2>
          <div className="mt-1 flex flex-wrap gap-2">
            <span className={cn(badge, tone.neutral)}>{skill.technicalName}</span>
            <span className={cn(badge, tone.info)}>plugin v{skill.version}</span>
            <span className={cn(badge, tone.neutral)}>guia {skill.guideVersion}</span>
            {skill.where.map((place) => (
              <span key={place} className={cn(badge, tone.neutral)}>
                {place}
              </span>
            ))}
          </div>
          <p className="mt-2 text-sm text-slate-600">{skill.summary}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to={skillDocPath(skill, skill.startDocId)} className={cn(btn.primary, btn.sm)}>
            <BookOpen className="h-4 w-4" />
            Abrir guia
          </Link>
          <Link to={skillDocPath(skill, skill.fullGuideDocId)} className={cn(btn.secondary, btn.sm)}>
            <FileText className="h-4 w-4" />
            Guia completo
          </Link>
          <Link to={skillDocPath(skill, skill.howToChangeDocId)} className={cn(btn.secondary, btn.sm)}>
            <Wrench className="h-4 w-4" />
            Como alterar
          </Link>
        </div>
      </div>

      <div className="mt-5 space-y-2">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Instalar (PowerShell)</p>
        {skill.installCommands.map((command) => (
          <Command key={command} text={command} />
        ))}
        <p className="text-xs text-slate-500">{skill.afterInstall}</p>
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Atualizar</p>
        <Command text={skill.updateCommand} />
      </div>

      <div className="mt-5">
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">As {skill.skills.length} skills do plugin</p>
        <div className="grid gap-2 md:grid-cols-2">
          {skill.skills.map((member) => (
            <Link
              key={member.docId}
              to={skillDocPath(skill, member.docId)}
              className="group flex items-center gap-3 rounded-lg border border-slate-200 p-3 transition hover:border-blue-300 hover:bg-blue-50/40"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900">
                  {member.title} <span className="ml-1 font-mono text-xs font-normal text-slate-500">{member.name}</span>
                </p>
                <p className="mt-0.5 text-xs text-slate-600">{member.summary}</p>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:text-blue-700" />
            </Link>
          ))}
        </div>
      </div>

      <p className="mt-4 flex items-center gap-1.5 text-xs text-slate-500">
        <ExternalLink className="h-3.5 w-3.5" />
        Fonte oficial: repositório <code className="rounded bg-slate-100 px-1 font-mono">ppi-padrao</code> no Azure DevOps (organização alzgraos, projeto PPI - ALZ Grãos).
      </p>
    </article>
  );
}

/** Skills publicadas no Regente: um card por plugin, com instalação, as skills dele e a documentação inteira. */
export function SkillsPage() {
  return (
    <div className="space-y-5">
      <section className={card}>
        <PageHeader title="Skills" description="Skills do Claude Code do time, com toda a documentação de cada uma." />
        <div className="grid gap-4 p-5 md:p-6">
          {SKILLS.map((skill) => (
            <SkillCard key={skill.slug} skill={skill} />
          ))}
        </div>
      </section>
    </div>
  );
}
