import { tone } from "@/lib/ui";
import type { ContainerEffectiveState } from "@/types/container";

export const STATE_LABEL: Record<ContainerEffectiveState, string> = {
  running: "Rodando",
  stopping: "Parando",
  removed: "Destruído",
  no_signal: "Sem sinal",
  orphan: "Órfão",
};

export const STATE_TONE: Record<ContainerEffectiveState, string> = {
  running: tone.success,
  stopping: tone.warning,
  removed: tone.neutral,
  no_signal: tone.warning,
  orphan: tone.danger,
};

export const STATE_HINT: Partial<Record<ContainerEffectiveState, string>> = {
  no_signal: "O worker do servidor parou de informar há mais de 90 s (caiu ou sem rede).",
  orphan: "A task já terminou e o container continua. O worker o destrói na próxima partida.",
};
