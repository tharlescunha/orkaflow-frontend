import { useEffect, useRef, useState } from "react";
import { Maximize2, MonitorOff } from "lucide-react";

import { cn } from "@/lib/utils";
import { getContainerScreenBlobUrl } from "@/services/api/containers";
import type { ContainerRead } from "@/types/container";

/** A tela do robô de UM container. Recarrega só quando o Regente recebeu um quadro novo (`frame_at` muda). */
export function ContainerScreen({ container, className, onOpen }: { container: ContainerRead; className?: string; onOpen?: () => void }) {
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
  const image = <img src={src} alt={`Tela do container ${container.name}`} className="h-full w-full object-contain" />;
  if (!onOpen) return <div className={cn("relative block overflow-hidden bg-slate-900", className)}>{image}</div>;
  return (
    <button type="button" onClick={onOpen} className={cn("group relative block overflow-hidden bg-slate-900", className)} title="Ver detalhes">
      {image}
      <span className="absolute right-2 top-2 rounded-md bg-slate-900/60 p-1 text-white opacity-0 transition group-hover:opacity-100">
        <Maximize2 className="h-3.5 w-3.5" />
      </span>
    </button>
  );
}
