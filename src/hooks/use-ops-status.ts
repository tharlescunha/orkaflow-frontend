import { useQuery } from "@tanstack/react-query";
import { getOpsStatus } from "@/services/api/ops";

const OPS_POLL_MS = 60_000;
// Servidor antigo (404), sem permissão (401/403) ou indisponível (503): para de perguntar.
const STOP_STATUSES = [401, 403, 404, 503];

// Um só hook para o aviso do topo e para a tela de Erros: as duas usam as mesmas opções e a mesma chave.
export function useOpsStatus() {
  return useQuery({
    queryKey: ["ops", "status"],
    queryFn: getOpsStatus,
    retry: false,
    staleTime: 30_000,
    refetchIntervalInBackground: false,
    refetchInterval: (query) => {
      const status = (query.state.error as { response?: { status?: number } } | null)?.response?.status;
      return status && STOP_STATUSES.includes(status) ? false : OPS_POLL_MS;
    },
  });
}
