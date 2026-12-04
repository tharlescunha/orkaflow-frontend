/**
 * Exportação para planilha: CSV com ponto e vírgula e BOM em UTF-8, o formato que o Excel em português abre direto
 * (acentos certos, colunas separadas).
 */
export type CsvCell = string | number | boolean | null | undefined;

/** Texto de uma célula: aspas e quebras de linha escapadas; o que começa com = + - @ ganha um apóstrofo (fórmula). */
export function csvCell(value: CsvCell): string {
  if (value === null || value === undefined) return "";
  let text = typeof value === "boolean" ? (value ? "sim" : "não") : String(value);
  if (/^[=+\-@\t\r]/.test(text) && typeof value !== "number") text = `'${text}`;
  if (/[";\r\n]/.test(text)) text = `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function buildCsv(header: string[], rows: CsvCell[][]): string {
  const lines = [header, ...rows].map((row) => row.map(csvCell).join(";"));
  return "﻿" + lines.join("\r\n");
}

/** Baixa o arquivo pelo navegador. */
export function downloadCsv(filename: string, header: string[], rows: CsvCell[][]): void {
  const blob = new Blob([buildCsv(header, rows)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/** tasks_2026-12-04_1405.csv */
export function csvFilename(prefix: string, now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  return `${prefix}_${date}_${pad(now.getHours())}${pad(now.getMinutes())}.csv`;
}
