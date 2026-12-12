import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Maximize2, MonitorOff, X } from "lucide-react";
import { Link } from "react-router-dom";

import { EmptyState } from "@/components/common/empty-state";
import { QueryError } from "@/components/common/query-error";
import { formatDuration, formatRelative } from "@/lib/format";
import { badge, card, cardHeader, cardTitle, tone } from "@/lib/ui";
import { cn } from "@/lib/utils";
import { getContainerScreenBlobUrl, listContainers } from "@/services/api/containers";
import type { ContainerRead } from "@/types/container";

const REFRESH_MS = 10_000;

/** A tela do robô de UM container. Recarrega só quando o Regente recebeu um quadro novo (`frame_at` muda). */
function ContainerScreen({ container, className, onOpen }: { container: ContainerRead; className?: string; onOpen?: () => void }) {
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const urlRef = useRef<string | null>(null);

  useEffect(() => {
    if (!container.has_frame) return;
    let cancelled = false;
    getContainerScreenBlobUrl(container.id)
      .then((url) => {
        if (cancelled) {
          URL.revokeObjectURL(url);
          return;
        }
        if (urlRef.current) URL.revokeObjectURL(urlRef.current);
        urlRef.current = url;
        setFailed(false);
        setSrc(url);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [container.id, container.has_frame, container.frame_at]);

  useEffect(
    () => () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    },
    []
  );

  if (!container.has_frame || failed || !src) {
    return (
      <div className={cn("flex flex-col items-center justify-center gap-1.5 bg-slate-100 text-slate-400", className)}>
        <MonitorOff className="h-8 w-8" strokeWidth={1.6} />
        <span className="text-xs font-medium">{container.has_frame && !failed ? "Carregando…" : "Sem tela ainda"}</span>
      </div>
    );
  }
  return (
    <button type="button" onClick={onOpen} className={cn("group relative block overflow-hidden bg-slate-900", className)} title="Ampliar">
      <img src={src} alt={`Tela do container ${container.name}`} className="h-full w-full object-contain" />
      <span className="absolute right-2 top-2 rounded-md bg-slate-900/60 p-1 text-white opacity-0 transition group-hover:opacity-100">
        <Maximize2 className="h-3.5 w-3.5" />
      </span>
    </button>
  );
}

/**
 * Telas ao vivo dos containers. Cada container tem a sua tela (último quadro que o robô gravou em out/): com 4
 * lançamentos rodando ao mesmo tempo, aparecem 4 quadros lado a lado e dá para ver qual travou.
 */
export function ContainerScreensCard() {
  const [open, setOpen] = useState<ContainerRead | null>(null);
  const query = useQuery({
    queryKey: ["containers", "active"],
    queryFn: () => listContainers("active"),
    refetchInterval: REFRESH_MS,
  });
  const items = query.data?.items ?? [];

  return (
    <section className={card}>
      <div className={cardHeader}>
        <h2 className={cardTitle}>Telas dos containers</h2>
        <span className="text-xs text-slate-500">Atualiza sozinho · último quadro de cada robô</span>
      </div>

      {query.isError ? (
        <div className="p-5">
          <QueryError error={query.error} what="as telas dos containers" onRetry={() => query.refetch()} retrying={query.isFetching} />
        </div>
      ) : items.length === 0 && !query.isLoading ? (
        <EmptyState compact title="Nenhum container rodando" description="Quando um robô em container começar, a tela dele aparece aqui." />
      ) : (
        <div className="grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <article key={item.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <ContainerScreen container={item} className="aspect-video w-full" onOpen={() => setOpen(item)} />
              <div className="space-y-1 px-3 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-semibold text-slate-800" title={item.automation_name ?? item.name}>
                    {item.automation_name ?? item.name}
                  </p>
                  <span
                    className={cn(
                      badge,
                      item.effective_state === "running" ? tone.success : item.effective_state === "stopping" ? tone.warning : tone.danger,
                      "shrink-0 whitespace-nowrap"
                    )}
                  >
                    {item.effective_state === "running" ? "Rodando" : item.effective_state === "stopping" ? "Parando" : item.effective_state === "no_signal" ? "Sem sinal" : "Órfão"}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  {item.task_id ? (
                    <Link to={`/tasks/${item.task_id}`} className="underline underline-offset-2">
                      task #{item.task_id}
                    </Link>
                  ) : (
                    item.name
                  )}
                  {item.running_seconds != null && ` · há ${formatDuration(item.running_seconds)}`}
                  {item.runner_name && ` · ${item.runner_name}`}
                </p>
                {item.has_frame && item.frame_at && <p className="text-xs text-slate-400">tela de {formatRelative(item.frame_at)}</p>}
              </div>
            </article>
          ))}
        </div>
      )}

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-6"
          role="dialog"
          aria-modal="true"
          onClick={() => setOpen(null)}
        >
          <div className="w-full max-w-5xl overflow-hidden rounded-xl bg-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-slate-800">{open.automation_name ?? open.name}</p>
                <p className="text-xs text-slate-500">
                  {open.name}
                  {open.task_id ? ` · task #${open.task_id}` : ""}
                </p>
              </div>
              <button
                type="button"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                onClick={() => setOpen(null)}
                aria-label="Fechar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <ContainerScreen container={items.find((item) => item.id === open.id) ?? open} className="aspect-video w-full" />
          </div>
        </div>
      )}
    </section>
  );
}
