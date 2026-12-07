import type { QueueItemInput } from "@/services/api/queue";

export const QUEUE_CHUNK = 1000; // o backend aceita até 1000 itens por chamada

export type ParsedQueueInput = { items: QueueItemInput[]; error?: string };

/** Divide uma linha de CSV respeitando aspas ("a;b" e "" dentro de aspas). */
function splitCsvLine(line: string, sep: string): string[] {
  const cells: string[] = [];
  let current = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else if (ch === '"') {
        quoted = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === sep) {
      cells.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current);
  return cells.map((c) => c.trim());
}

/**
 * Lê o que o usuário colou ou carregou:
 * - JSON: lista `[{"ref": "...", "payload": {...}}]` (ou `["A", "B"]`);
 * - CSV (`;` ou `,`) com cabeçalho: coluna `ref` (ou a primeira) vira o identificador, as demais viram o payload;
 * - texto simples: uma referência por linha.
 */
export function parseQueueInput(raw: string): ParsedQueueInput {
  const text = (raw.charCodeAt(0) === 0xfeff ? raw.slice(1) : raw).trim();
  if (!text) return { items: [], error: "Cole ou carregue ao menos um item." };

  if (text.startsWith("[") || text.startsWith("{")) {
    try {
      const data = JSON.parse(text);
      const list = Array.isArray(data) ? data : Array.isArray(data?.items) ? data.items : null;
      if (!list) return { items: [], error: "O JSON precisa ser uma lista de itens." };
      const items: QueueItemInput[] = [];
      for (const entry of list) {
        if (typeof entry === "string" || typeof entry === "number") {
          items.push({ ref: String(entry) });
        } else if (entry && typeof entry === "object" && String((entry as { ref?: unknown }).ref ?? "").trim()) {
          const { ref, payload } = entry as { ref: unknown; payload?: unknown };
          items.push({
            ref: String(ref).trim(),
            payload: payload && typeof payload === "object" && !Array.isArray(payload) ? (payload as Record<string, unknown>) : null,
          });
        } else {
          return { items: [], error: "Todo item do JSON precisa ter `ref`." };
        }
      }
      return { items };
    } catch {
      return { items: [], error: "JSON inválido." };
    }
  }

  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  const sep = lines[0].includes(";") ? ";" : lines[0].includes(",") ? "," : null;
  if (sep) {
    const header = splitCsvLine(lines[0], sep);
    const refIndex = Math.max(0, header.findIndex((h) => h.toLowerCase() === "ref"));
    const items: QueueItemInput[] = [];
    for (const line of lines.slice(1)) {
      const cells = splitCsvLine(line, sep);
      const ref = (cells[refIndex] ?? "").trim();
      if (!ref) continue;
      const payload: Record<string, unknown> = {};
      header.forEach((name, index) => {
        if (index !== refIndex && name) payload[name] = cells[index] ?? "";
      });
      items.push({ ref, payload: Object.keys(payload).length ? payload : null });
    }
    return items.length ? { items } : { items: [], error: "Nenhuma linha com referência no CSV." };
  }

  return { items: lines.map((l) => ({ ref: l.trim() })) };
}

export function chunkItems<T>(items: T[], size = QUEUE_CHUNK): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) chunks.push(items.slice(i, i + size));
  return chunks;
}
