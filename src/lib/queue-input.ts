import type { QueueItemInput } from "@/services/api/queue";

export const QUEUE_CHUNK = 1000; // o backend aceita até 1000 itens por chamada
export const QUEUE_REF_MAX = 200; // limite do backend para `ref`

export type ParsedQueueInput = { items: QueueItemInput[]; error?: string };

/** Lê o CSV inteiro respeitando aspas (inclusive `""` e quebra de linha dentro de aspas). Devolve só linhas não vazias. */
function parseCsv(text: string, sep: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const endRow = () => {
    row.push(cell.trim());
    cell = "";
    if (row.some((c) => c !== "")) rows.push(row);
    row = [];
  };
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        quoted = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === sep) {
      row.push(cell.trim());
      cell = "";
    } else if (ch === "\n") {
      endRow();
    } else if (ch !== "\r") {
      cell += ch;
    }
  }
  endRow();
  return rows;
}

function refError(ref: string, where: string): string | null {
  return ref.length > QUEUE_REF_MAX ? `${where}: a referência passa de ${QUEUE_REF_MAX} caracteres.` : null;
}

/**
 * Lê o que o usuário colou ou carregou:
 * - JSON: lista `[{"ref": "...", "payload": {...}}]` (ou `["A", "B"]`);
 * - CSV (`;` ou `,`) cujo cabeçalho tenha a coluna `ref`: ela é o identificador e as demais viram o payload;
 * - texto simples (inclusive linhas com vírgula, sem coluna `ref`): uma referência por linha, a linha inteira.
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
      for (const [index, entry] of list.entries()) {
        const where = `Item ${index + 1} do JSON`;
        let ref: string;
        let payload: Record<string, unknown> | null = null;
        if (typeof entry === "string") {
          ref = entry.trim();
        } else if (typeof entry === "number") {
          if (!Number.isSafeInteger(entry)) return { items: [], error: `${where}: número fora da precisão segura; use texto entre aspas.` };
          ref = String(entry);
        } else if (entry && typeof entry === "object") {
          const raw = (entry as { ref?: unknown }).ref;
          if (typeof raw === "number" && !Number.isSafeInteger(raw)) {
            return { items: [], error: `${where}: número fora da precisão segura; use texto entre aspas.` };
          }
          if (typeof raw !== "string" && typeof raw !== "number") return { items: [], error: `${where} precisa ter \`ref\` em texto ou número.` };
          ref = String(raw).trim();
          const p = (entry as { payload?: unknown }).payload;
          if (p !== undefined && p !== null && (typeof p !== "object" || Array.isArray(p))) {
            return { items: [], error: `${where}: \`payload\` precisa ser um objeto (ex.: {"valor": 10}).` };
          }
          payload = p ? (p as Record<string, unknown>) : null;
        } else {
          return { items: [], error: `${where} precisa ter \`ref\`.` };
        }
        if (!ref) return { items: [], error: `${where} precisa ter \`ref\`.` };
        const tooLong = refError(ref, where);
        if (tooLong) return { items: [], error: tooLong };
        items.push({ ref, payload });
      }
      return { items };
    } catch {
      return { items: [], error: "JSON inválido. Para uma lista simples, não comece a linha com [ ou {." };
    }
  }

  const firstLine = text.split(/\r?\n/, 1)[0];
  const sep = firstLine.includes(";") ? ";" : firstLine.includes(",") ? "," : null;
  if (sep) {
    const rows = parseCsv(text, sep);
    const header = rows[0] ?? [];
    const refIndex = header.findIndex((h) => h.toLowerCase() === "ref");
    const named = header.map((h) => h.trim().toLowerCase()).filter(Boolean);
    if (refIndex >= 0 && new Set(named).size !== named.length) {
      return { items: [], error: "O cabeçalho do CSV tem colunas com o mesmo nome. Deixe cada coluna com um nome diferente." };
    }
    if (refIndex >= 0) {
      const items: QueueItemInput[] = [];
      for (const [offset, cells] of rows.slice(1).entries()) {
        const ref = (cells[refIndex] ?? "").trim();
        if (!ref) continue;
        const tooLong = refError(ref, `Linha ${offset + 2}`);
        if (tooLong) return { items: [], error: tooLong };
        const data: Record<string, unknown> = Object.create(null);
        header.forEach((name, index) => {
          if (index !== refIndex && name) data[name] = cells[index] ?? "";
        });
        const payload = { ...data }; // objeto comum (cabeçalho `__proto__` vira coluna normal)
        items.push({ ref, payload: Object.keys(payload).length ? payload : null });
      }
      return items.length ? { items } : { items: [], error: "Nenhuma linha com referência no CSV." };
    }
  }

  const items: QueueItemInput[] = [];
  for (const [index, line] of text.split(/\r?\n/).entries()) {
    const ref = line.trim();
    if (!ref) continue;
    const tooLong = refError(ref, `Linha ${index + 1}`);
    if (tooLong) return { items: [], error: tooLong };
    items.push({ ref });
  }
  return { items };
}

export function chunkItems<T>(items: T[], size = QUEUE_CHUNK): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) chunks.push(items.slice(i, i + size));
  return chunks;
}
