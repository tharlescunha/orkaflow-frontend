import { createContext, isValidElement, useContext, type MouseEvent, type ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { Link } from "react-router-dom";

import { CopyButton } from "@/components/common/copy-button";
import { sectionId, subsectionId } from "./section-id";

// Markdown completo (títulos, tabelas, listas, blocos de código, links) para a documentação das skills.
// Monta elementos React, nunca innerHTML: o texto não vira HTML solto. HTML escrito dentro do Markdown
// aparece como texto, exceto as âncoras `<a id="x"></a>` que o guia usa antes dos títulos (viram o id do título) e os
// comentários `<!-- ... -->`, que não aparecem (o texto original, na aba própria, mostra tudo).

type MdNode = {
  type: string;
  value?: string;
  children?: MdNode[];
  data?: { hProperties?: Record<string, string> };
};

const ANCHOR = /^<a id="([^"]+)">\s*<\/a>$/;

function anchorOf(node: MdNode): string | null {
  if (node.type === "html" && node.value) {
    const m = ANCHOR.exec(node.value.trim());
    return m ? m[1] : null;
  }
  if (node.type === "paragraph" && node.children && node.children.length > 0 && node.children.every((c) => c.type === "html")) {
    const m = ANCHOR.exec(node.children.map((c) => c.value ?? "").join("").trim());
    return m ? m[1] : null;
  }
  return null;
}

function remarkAnchors() {
  return (tree: MdNode) => {
    let h2 = 0;
    let h3 = 0;
    const walk = (node: MdNode) => {
      if (!node.children) return;
      const kids: MdNode[] = [];
      let pending: string | null = null;
      for (const child of node.children) {
        const anchor = anchorOf(child);
        if (anchor) {
          pending = anchor;
          continue;
        }
        if (child.type === "heading") {
          const depth = (child as MdNode & { depth?: number }).depth;
          let id: string | null = pending;
          if (depth === 2) {
            h2 += 1;
            if (!id) id = sectionId(h2);
          } else if (depth === 3) {
            h3 += 1;
            if (!id) id = subsectionId(h3);
          }
          if (id) child.data = { ...child.data, hProperties: { ...child.data?.hProperties, id } };
          pending = null;
        } else if (child.type !== "html") {
          pending = null;
        }
        if (child.type === "html") {
          const raw = (child.value ?? "").trim();
          if (raw.startsWith("<!--") && raw.endsWith("-->")) continue; // comentário HTML: não aparece
          // Outro HTML solto vira texto visível (nada some da leitura).
          const asText: MdNode = { type: "text", value: child.value ?? "" };
          kids.push(["root", "blockquote", "listItem"].includes(node.type) ? { type: "paragraph", children: [asText] } : asText);
          continue;
        }
        walk(child);
        kids.push(child);
      }
      node.children = kids;
    };
    walk(tree);
  };
}

function goToAnchor(event: MouseEvent<HTMLAnchorElement>, href: string) {
  event.preventDefault();
  document.getElementById(decodeURIComponent(href.slice(1)))?.scrollIntoView({ behavior: "smooth", block: "start" });
}

const components: Components = {
  h1: (p) => <h1 className="mb-4 mt-2 text-2xl font-semibold tracking-tight text-slate-900" {...strip(p)} />,
  h2: (p) => <h2 className="mb-3 mt-10 scroll-mt-4 border-b border-slate-200 pb-2 text-xl font-semibold tracking-tight text-slate-900" {...strip(p)} />,
  h3: (p) => <h3 className="mb-2 mt-7 scroll-mt-4 text-lg font-semibold text-slate-900" {...strip(p)} />,
  h4: (p) => <h4 className="mb-2 mt-5 scroll-mt-4 text-base font-semibold text-slate-900" {...strip(p)} />,
  h5: (p) => <h5 className="mb-1 mt-4 text-sm font-semibold text-slate-900" {...strip(p)} />,
  h6: (p) => <h6 className="mb-1 mt-4 text-sm font-semibold text-slate-700" {...strip(p)} />,
  p: (p) => <p className="my-3 text-sm leading-7 text-slate-700" {...strip(p)} />,
  ul: (p) => <ul className="my-3 list-disc space-y-1 pl-6 text-sm leading-7 text-slate-700" {...strip(p)} />,
  ol: (p) => <ol className="my-3 list-decimal space-y-1 pl-6 text-sm leading-7 text-slate-700" {...strip(p)} />,
  li: (p) => <li className="pl-1" {...strip(p)} />,
  strong: (p) => <strong className="font-semibold text-slate-900" {...strip(p)} />,
  em: (p) => <em className="italic" {...strip(p)} />,
  hr: () => <hr className="my-8 border-slate-200" />,
  blockquote: (p) => <blockquote className="my-4 border-l-4 border-blue-200 bg-blue-50/50 px-4 py-1 text-slate-700" {...strip(p)} />,
  table: (p) => (
    <div className="my-4 overflow-x-auto rounded-lg border border-slate-200">
      <table className="w-full border-collapse text-left text-sm" {...strip(p)} />
    </div>
  ),
  thead: (p) => <thead className="bg-slate-50" {...strip(p)} />,
  th: (p) => <th className="border-b border-slate-200 px-3 py-2 align-top text-xs font-semibold uppercase tracking-wide text-slate-600" {...strip(p)} />,
  td: (p) => <td className="border-b border-slate-100 px-3 py-2 align-top leading-6 text-slate-700" {...strip(p)} />,
  pre: (p) => {
    const rest = strip(p);
    const text = textOf(rest.children).replace(/\n$/, "");
    return (
      <div className="group relative my-4">
        <CopyButton text={text} className="absolute right-2 top-2 z-10 border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 hover:text-white" />
        <pre
          className="overflow-x-auto rounded-lg bg-slate-950 p-4 pr-24 font-mono text-xs leading-relaxed text-slate-100 [&_code]:bg-transparent [&_code]:p-0 [&_code]:text-slate-100"
          {...rest}
        />
      </div>
    );
  },
  code: (p) => <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[0.85em] text-slate-800" {...strip(p)} />,
  a: function MarkdownLink({ href, children }) {
    const docLinks = useContext(DocLinksContext);
    const docLink = href ? docLinks[href] : undefined;
    if (docLink) {
      return (
        <Link to={docLink} className="font-medium text-blue-700 underline-offset-2 hover:underline">
          {children}
        </Link>
      );
    }
    if (href?.startsWith("#")) {
      return (
        <a href={href} onClick={(e) => goToAnchor(e, href)} className="font-medium text-blue-700 underline-offset-2 hover:underline">
          {children}
        </a>
      );
    }
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className="break-words font-medium text-blue-700 underline-offset-2 hover:underline">
        {children}
      </a>
    );
  },
};

// Texto puro de um trecho de React (usado para copiar o bloco de código).
function textOf(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement(node)) return textOf((node.props as { children?: ReactNode }).children);
  return "";
}

// Links entre páginas do guia ("ppi-task.md" -> rota da página), entregues pelo FullMarkdown.
const DocLinksContext = createContext<Record<string, string>>({});

// Tira a propriedade `node` que o react-markdown entrega, para não cair no elemento do DOM.
function strip<T extends { node?: unknown; ref?: unknown }>(props: T): Omit<T, "node" | "ref"> {
  const { node, ref, ...rest } = props;
  void node;
  void ref;
  return rest;
}

// Ajuste só na exibição (o texto original não muda): em linha de tabela, o "|" dentro de `código` vira "\|"
// (senão o GFM parte a célula e o resto do texto some).
function prepareForDisplay(text: string) {
  let inFence = false;
  return text
    .split("\n")
    .map((line) => {
      if (line.trimStart().startsWith("```")) {
        inFence = !inFence;
        return line;
      }
      if (inFence || !line.trimStart().startsWith("|")) return line;
      return line.replace(/`[^`\n]*`/g, (span) => span.replace(/(?<!\\)\|/g, "\\|"));
    })
    .join("\n");
}

export function FullMarkdown({ text, docLinks = {} }: { text: string; docLinks?: Record<string, string> }) {
  return (
    <DocLinksContext.Provider value={docLinks}>
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkAnchors]} components={components}>
        {prepareForDisplay(text)}
      </ReactMarkdown>
    </DocLinksContext.Provider>
  );
}
