import { Download } from "lucide-react";

import { btn } from "@/lib/ui";
import { csvFilename, downloadCsv, type CsvCell } from "@/lib/csv";

type ExportCsvButtonProps = {
  /** prefixo do arquivo, ex.: "tasks" gera tasks_2026-12-04_1405.csv */
  filePrefix: string;
  header: string[];
  /** linhas já formatadas: chamada só no clique, para não pesar a tela */
  getRows: () => CsvCell[][];
  disabled?: boolean;
  title?: string;
};

/** Botão "Exportar CSV": baixa as linhas que estão na tela, em CSV que o Excel abre direto. */
export function ExportCsvButton({ filePrefix, header, getRows, disabled, title }: ExportCsvButtonProps) {
  return (
    <button
      type="button"
      className={btn.secondary}
      disabled={disabled}
      title={title ?? "Baixa as linhas que estão na tela (respeita os filtros) em CSV, para abrir no Excel"}
      onClick={() => downloadCsv(csvFilename(filePrefix), header, getRows())}
    >
      <Download className="h-4 w-4" />
      Exportar CSV
    </button>
  );
}
