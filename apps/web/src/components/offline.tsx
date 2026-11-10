"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CloudOff, UploadCloud } from "lucide-react";
import { enviarFila, lerCatalogo, lerFila, salvarCatalogo, type Catalogo } from "@/lib/offline/banco";

/** Registra o service worker (app instalável + página sem internet). */
export function RegistrarSW() {
  useEffect(() => {
    if (!("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") return;
    navigator.serviceWorker
      .register("/sw.js")
      .then((reg) => reg.active?.postMessage("atualizar-offline"))
      .catch(() => undefined);
  }, []);
  return null;
}

const SEIS_HORAS = 6 * 60 * 60 * 1000;

/**
 * Para quem lança estoque: mantém a lista de produtos no aparelho (para lançar sem internet)
 * e envia a fila assim que a conexão volta. Mostra uma faixa quando está sem internet ou há itens na fila.
 */
export function SincronizadorOffline({ usuarioId, lanca }: { usuarioId: string; lanca: boolean }) {
  const [online, setOnline] = useState(true);
  const [pendentes, setPendentes] = useState(0);

  useEffect(() => {
    let vivo = true;
    const contar = () => lerFila().then((f) => vivo && setPendentes(f.length)).catch(() => undefined);

    async function sincronizar() {
      if (!navigator.onLine) return;
      if (lanca) {
        try {
          const atual = await lerCatalogo();
          if (!atual || atual.usuario !== usuarioId || Date.now() - Date.parse(atual.baixadoEm) > SEIS_HORAS) {
            const r = await fetch("/api/offline/catalogo", { cache: "no-store" });
            if (r.ok) await salvarCatalogo((await r.json()) as Catalogo);
          }
        } catch {
          /* tenta na próxima */
        }
      }
      await enviarFila().catch(() => undefined);
      contar();
    }

    setOnline(navigator.onLine);
    void sincronizar();
    const on = () => {
      setOnline(true);
      void sincronizar();
    };
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    window.addEventListener("mt-fila", contar);
    return () => {
      vivo = false;
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
      window.removeEventListener("mt-fila", contar);
    };
  }, [usuarioId, lanca]);

  if (online && !pendentes) return null;
  return (
    <div role="status" className="mb-4 flex items-center gap-2 rounded-xl bg-alerta-fundo px-3 py-2 text-sm text-alerta">
      {online ? <UploadCloud className="size-4 shrink-0" aria-hidden /> : <CloudOff className="size-4 shrink-0" aria-hidden />}
      <span className="flex-1">
        {!online ? "Sem internet. " : ""}
        {pendentes ? `${pendentes} ${pendentes === 1 ? "lançamento aguardando" : "lançamentos aguardando"} envio.` : "As telas precisam de internet."}
      </span>
      {lanca || pendentes ? (
        <Link href="/offline" className="shrink-0 font-semibold underline">
          Lançar sem internet
        </Link>
      ) : null}
    </div>
  );
}
