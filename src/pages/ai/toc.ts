import { sectionId, subsectionId } from "@/components/markdown/section-id";

export type TocItem = { id: string; title: string; level: 2 | 3 };

// Índice lateral: títulos ## e ### do documento (fora de blocos de código), com o mesmo id que o renderizador usa.
export function buildToc(content: string): TocItem[] {
  const items: TocItem[] = [];
  let inFence = false;
  let pending: string | null = null;
  let h2 = 0;
  let h3 = 0;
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
    const heading = /^(#{2,3})\s+(.*)$/.exec(raw);
    if (heading) {
      const level = heading[1].length as 2 | 3;
      let id = pending;
      if (level === 2) {
        h2 += 1;
        id = id ?? sectionId(h2);
      } else {
        h3 += 1;
        id = id ?? subsectionId(h3);
      }
      items.push({ id, title: heading[2].replace(/[`*]/g, "").trim(), level });
    }
    if (line) pending = null;
  }
  return items;
}
