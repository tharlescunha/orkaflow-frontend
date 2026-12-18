import { useMemo, useState } from "react";
import { Check, Copy, Download, FileText } from "lucide-react";
import { Navigate, useParams } from "react-router-dom";

import { PageHeader } from "@/components/common/page-header";
import { FullMarkdown } from "@/components/markdown/full-markdown";
import { sectionId } from "@/components/markdown/section-id";
import { findSkill, type SkillDoc } from "@/content/skills";
import { badge, btn, card, filterChip, tone } from "@/lib/ui";
import { cn } from "@/lib/utils";

type TocItem = { id: string; title: string };

// Índice lateral: títulos de nível 2 do documento (fora de blocos de código), com o mesmo id que o renderizador usa.
function buildToc(content: string): TocItem[] {
  const items: TocItem[] = [];
  let inFence = false;
  let pending: string | null = null;
  let n = 0;
  for (const raw of content.replace(/\r\n/g, "\n").split("\n")) {
    const line = raw.trim();
    if (line.startsWith("```")) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const anchor = /^<a id="([^"]+)">\s*<\/a>$/.exec(line);
    if (anchor) {
      pending = anchor[1];
      continue;
    }
    const heading = /^##\s+(.*)$/.exec(raw);
    if (heading) {
      n += 1;
      items.push({ id: pending ?? sectionId(n), title: heading[1].replace(/[`*]/g, "").trim() });
    }
    if (line) pending = null;
  }
  return items;
}

function DocView({ doc }: { doc: SkillDoc }) {
  const [raw, setRaw] = useState(false);
  const [copied, setCopied] = useState(false);
  const toc = useMemo(() => buildToc(doc.content), [doc.content]);

  async function copy() {
    await navigator.clipboard.writeText(doc.content);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  function download() {
    const url = URL.createObjectURL(new Blob([doc.content], { type: "text/markdown;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = doc.fileName;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="grid gap-6 p-5 md:p-6 lg:grid-cols-[260px_minmax(0,1fr)]">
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
              className="block border-l-2 border-transparent py-1 pl-3 text-slate-600 transition hover:border-blue-500 hover:text-blue-700"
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
          <button type="button" className={cn(btn.secondary, btn.sm)} onClick={copy}>
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? "Copiado" : "Copiar tudo"}
          </button>
          <button type="button" className={cn(btn.secondary, btn.sm)} onClick={download}>
            <Download className="h-4 w-4" />
            Baixar .md
          </button>
        </div>
        {raw ? (
          <pre className="overflow-x-auto whitespace-pre-wrap break-words rounded-lg bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">{doc.content}</pre>
        ) : (
          <FullMarkdown text={doc.content} />
        )}
      </div>
    </div>
  );
}

/** Página de uma skill: dados da skill e a documentação inteira, com índice, texto original e cópia. */
export function SkillDetailPage() {
  const { slug } = useParams();
  const skill = findSkill(slug);
  const [docId, setDocId] = useState<string | null>(null);
  if (!skill) return <Navigate to="/ai/skills" replace />;
  const doc = skill.docs.find((d) => d.id === docId) ?? skill.docs[0];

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
              <span className={cn(badge, tone.neutral)}>v{skill.version}</span>
              {skill.where.map((place) => (
                <span key={place} className={cn(badge, tone.info)}>
                  {place}
                </span>
              ))}
            </div>
          }
        />
        {skill.docs.length > 1 && (
          <div className="flex flex-wrap gap-2 border-b border-slate-100 px-5 py-3 md:px-6">
            {skill.docs.map((d) => (
              <button key={d.id} type="button" className={filterChip(d.id === doc.id)} onClick={() => setDocId(d.id)}>
                <FileText className="h-3.5 w-3.5" />
                {d.title}
              </button>
            ))}
          </div>
        )}
        <DocView key={doc.id} doc={doc} />
      </section>
    </div>
  );
}
