import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { Link, Navigate, useParams } from "react-router-dom";

import { CopyButton } from "@/components/common/copy-button";
import { PageHeader } from "@/components/common/page-header";
import { FullMarkdown } from "@/components/markdown/full-markdown";
import { findSkill, skillDocLinks, skillDocPath, type Skill, type SkillDoc } from "@/content/skills";
import { buildToc } from "./toc";
import { badge, btn, card, filterChip, tone } from "@/lib/ui";
import { cn } from "@/lib/utils";

function DocView({ skill, doc }: { skill: Skill; doc: SkillDoc }) {
  const [raw, setRaw] = useState(false);
  const toc = useMemo(() => buildToc(doc.content), [doc.content]);
  const links = useMemo(() => skillDocLinks(skill), [skill]);

  function download() {
    const url = URL.createObjectURL(new Blob([doc.content], { type: "text/markdown;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = doc.fileName;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="grid gap-6 p-5 md:p-6 lg:grid-cols-[280px_minmax(0,1fr)]">
      <aside className="lg:sticky lg:top-4 lg:max-h-[calc(100vh-6rem)] lg:self-start lg:overflow-y-auto">
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">Neste documento</p>
        <nav className="space-y-0.5 border-l border-slate-200 text-sm">
          {toc.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={(e) => {
                e.preventDefault();
                document.getElementById(item.id)?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              className={cn(
                "block border-l-2 border-transparent py-1 text-slate-600 transition hover:border-blue-500 hover:text-blue-700",
                item.level === 2 ? "pl-3" : "pl-6 text-xs"
              )}
            >
              {item.title}
            </a>
          ))}
        </nav>
      </aside>

      <div className="min-w-0">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <button type="button" className={filterChip(!raw)} onClick={() => setRaw(false)}>
            Formatado
          </button>
          <button type="button" className={filterChip(raw)} onClick={() => setRaw(true)}>
            Texto original (Markdown)
          </button>
          <span className="flex-1" />
          <CopyButton text={doc.content} label="Copiar tudo" className="h-8" />
          <button type="button" className={cn(btn.secondary, btn.sm)} onClick={download}>
            <Download className="h-4 w-4" />
            Baixar .md
          </button>
        </div>
        {raw ? (
          <pre className="overflow-x-auto whitespace-pre-wrap break-words rounded-lg bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">{doc.content}</pre>
        ) : (
          <FullMarkdown text={doc.content} docLinks={links} />
        )}
      </div>
    </div>
  );
}

/** Página de um documento da skill: guia, guia completo, como alterar ou a página de cada skill do plugin. */
export function SkillDetailPage() {
  const { slug, docId } = useParams();
  const skill = findSkill(slug);
  if (!skill) return <Navigate to="/ai/skills" replace />;
  const doc = skill.docs.find((d) => d.id === (docId ?? skill.startDocId));
  if (!doc) return <Navigate to={skillDocPath(skill, skill.startDocId)} replace />;

  const guideIds = [skill.startDocId, skill.fullGuideDocId, skill.howToChangeDocId];
  const guideDocs = skill.docs.filter((d) => guideIds.includes(d.id));
  const memberDocs = skill.skills.map((m) => ({ ...m, doc: skill.docs.find((d) => d.id === m.docId) })).filter((m) => m.doc);

  return (
    <div className="space-y-5">
      <section className={card}>
        <PageHeader
          title={skill.name}
          description={skill.summary}
          backTo="/ai/skills"
          backLabel="Skills"
          meta={
            <div className="flex flex-wrap gap-2">
              <span className={cn(badge, tone.neutral)}>{skill.technicalName}</span>
              <span className={cn(badge, tone.info)}>plugin v{skill.version}</span>
              <span className={cn(badge, tone.neutral)}>guia {skill.guideVersion}</span>
            </div>
          }
        />
        <div className="space-y-2 border-b border-slate-100 px-5 py-3 md:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-16 text-xs font-medium uppercase tracking-wide text-slate-500">Guia</span>
            {guideDocs.map((d) => (
              <Link key={d.id} to={skillDocPath(skill, d.id)} className={filterChip(d.id === doc.id)}>
                {d.title}
              </Link>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-16 text-xs font-medium uppercase tracking-wide text-slate-500">Skills</span>
            {memberDocs.map((m) => (
              <Link key={m.docId} to={skillDocPath(skill, m.docId)} title={m.title} className={filterChip(m.docId === doc.id)}>
                {m.name}
              </Link>
            ))}
          </div>
        </div>
        <DocView key={doc.id} skill={skill} doc={doc} />
      </section>
    </div>
  );
}
