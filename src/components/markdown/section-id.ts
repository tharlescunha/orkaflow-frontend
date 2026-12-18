// Identificadores dos títulos de nível 2 e 3 sem âncora própria: ordem de aparição (usados pelo renderizador e pelo índice).
export function sectionId(index: number) {
  return `sec-${index}`;
}

export function subsectionId(index: number) {
  return `sub-${index}`;
}
