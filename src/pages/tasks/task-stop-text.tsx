// Tempos reais do worker: confere o pedido de parada a cada 5 s e, em robô com Maestro, espera até 20 s
// o robô fechar o que estava fazendo antes de encerrar o processo.
const SAFE_STOP_TEXT =
  "A parada segura costuma levar de 5 a 25 segundos: o worker confere o pedido a cada 5 segundos e, se o robô usa o Maestro, espera até 20 segundos ele fechar o que estava fazendo.";

const FORCE_STOP_TEXT =
  "O processo é interrompido na hora, sem esperar o robô terminar o que estava fazendo. Itens em andamento podem ficar pela metade. Use só quando a parada segura não funcionou.";

function queueSentence(reserved: number | null) {
  if (reserved === null) return null;
  if (reserved === 0) return null;
  return reserved === 1
    ? "1 item da fila de entrada está reservado por esta task e volta a ficar pendente quando ela terminar, para outra execução pegar."
    : `${reserved} itens da fila de entrada estão reservados por esta task e voltam a ficar pendentes quando ela terminar, para outra execução pegar.`;
}

export function SafeStopDescription({ reserved }: { reserved: number | null }) {
  const queue = queueSentence(reserved);
  return (
    <>
      O robô recebe o pedido e encerra no próximo ponto seguro. {SAFE_STOP_TEXT}
      {queue ? ` ${queue}` : ""}
    </>
  );
}

export function ForceStopDescription({ reserved }: { reserved: number | null }) {
  const queue = queueSentence(reserved);
  return (
    <>
      {FORCE_STOP_TEXT}
      {queue ? ` ${queue}` : ""}
    </>
  );
}
