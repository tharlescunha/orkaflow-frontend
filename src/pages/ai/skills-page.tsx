import { ChevronRight, Puzzle } from "lucide-react";
import { Link } from "react-router-dom";

import { PageHeader } from "@/components/common/page-header";
import { SKILLS } from "@/content/skills";
import { badge, card, tone } from "@/lib/ui";
import { cn } from "@/lib/utils";

/** Skills publicadas no Regente: lista com um cartão por skill; clicar abre a documentação completa. */
export function SkillsPage() {
  return (
    <div className="space-y-5">
      <section className={card}>
        <PageHeader title="Skills" description="Skills do Claude Code do time, com toda a documentação de cada uma." />
        <div className="grid gap-3 p-5 md:p-6">
          {SKILLS.map((skill) => (
            <Link
              key={skill.slug}
              to={`/ai/skills/${skill.slug}`}
              className="group flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 transition hover:border-blue-300 hover:bg-blue-50/40"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <Puzzle className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-base font-semibold text-slate-900">
                  {skill.name} <span className="ml-1 text-xs font-normal text-slate-500">{skill.technicalName} · v{skill.version}</span>
                </p>
                <p className="mt-0.5 text-sm text-slate-600">{skill.summary}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {skill.where.map((place) => (
                    <span key={place} className={cn(badge, tone.info)}>
                      {place}
                    </span>
                  ))}
                  <span className={cn(badge, tone.neutral)}>
                    {skill.docs.length} {skill.docs.length === 1 ? "documento" : "documentos"}
                  </span>
                </div>
              </div>
              <ChevronRight className="h-5 w-5 shrink-0 text-slate-400 transition group-hover:text-blue-700" />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
