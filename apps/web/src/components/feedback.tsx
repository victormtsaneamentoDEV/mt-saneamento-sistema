"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { cx } from "./ui";

/**
 * Confirmações e mensagens no estilo do sistema (no lugar de confirm()/prompt() do navegador).
 *   const confirmar = useConfirmar();
 *   const r = await confirmar({ titulo: "Cancelar o pedido?", texto: "...", botao: "Cancelar pedido", perigo: true, pedirTexto: { rotulo: "Motivo" } });
 *   if (r) ... r.texto
 *   const avisar = useAvisar();
 *   avisar("Pedido avançou para Confirmado");             // some sozinho
 *   avisar("Item removido", { desfazer: () => ... });     // com botão Desfazer
 *   avisar("Não deu para salvar", { tipo: "erro" });  // fica até fechar
 */

export interface PedidoConfirmacao {
  titulo: string;
  texto?: ReactNode;
  botao?: string;
  cancelar?: string;
  perigo?: boolean;
  pedirTexto?: { rotulo: string; obrigatorio?: boolean; inicial?: string; placeholder?: string };
}
type Resposta = false | { texto: string };

interface Toast {
  id: number;
  texto: string;
  tipo: "ok" | "erro" | "info";
  desfazer?: () => void;
}

const Ctx = createContext<{
  confirmar: (p: PedidoConfirmacao) => Promise<Resposta>;
  avisar: (texto: string, o?: { tipo?: Toast["tipo"]; desfazer?: () => void }) => void;
} | null>(null);

export function useConfirmar() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useConfirmar fora do <Feedback>");
  return c.confirmar;
}

export function useAvisar() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAvisar fora do <Feedback>");
  return c.avisar;
}

export function Feedback({ children }: { children: ReactNode }) {
  const [pedido, setPedido] = useState<(PedidoConfirmacao & { resolver: (r: Resposta) => void }) | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const seq = useRef(0);

  const confirmar = useCallback(
    (p: PedidoConfirmacao) => new Promise<Resposta>((resolver) => setPedido({ ...p, resolver })),
    [],
  );

  const fechar = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const avisar = useCallback(
    (texto: string, o: { tipo?: Toast["tipo"]; desfazer?: () => void } = {}) => {
      const id = ++seq.current;
      const tipo = o.tipo ?? "ok";
      setToasts((t) => [...t.slice(-2), { id, texto, tipo, desfazer: o.desfazer }]);
      if (tipo !== "erro") setTimeout(() => fechar(id), o.desfazer ? 6000 : 4000);
    },
    [fechar],
  );

  return (
    <Ctx.Provider value={{ confirmar, avisar }}>
      {children}
      {pedido ? (
        <Janela
          p={pedido}
          responder={(r) => {
            pedido.resolver(r);
            setPedido(null);
          }}
        />
      ) : null}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 md:bottom-6 md:left-auto md:right-6 md:items-end">
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.tipo === "erro" ? "alert" : "status"}
            className={cx(
              "toast-entra pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-[10px] px-4 py-3 text-sm shadow-[var(--sombra)]",
              t.tipo === "erro" ? "border border-perigo/30 bg-perigo-fundo text-perigo" : "bg-toast text-sobre-toast",
            )}
          >
            {t.tipo === "erro" ? (
              <AlertTriangle className="size-5 shrink-0" aria-hidden />
            ) : t.tipo === "info" ? (
              <Info className="size-5 shrink-0" aria-hidden />
            ) : (
              <CheckCircle2 className="size-5 shrink-0 text-[#7fd4a6]" aria-hidden />
            )}
            <span className="flex-1">{t.texto}</span>
            {t.desfazer ? (
              <button
                type="button"
                className="min-h-9 px-1 font-bold text-[#a9c1ff]"
                onClick={() => {
                  t.desfazer!();
                  fechar(t.id);
                }}
              >
                Desfazer
              </button>
            ) : null}
            {t.tipo === "erro" ? (
              <button type="button" aria-label="Fechar" className="p-1" onClick={() => fechar(t.id)}>
                <X className="size-4" aria-hidden />
              </button>
            ) : null}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

function Janela({ p, responder }: { p: PedidoConfirmacao; responder: (r: Resposta) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [texto, setTexto] = useState(p.pedirTexto?.inicial ?? "");
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    const cancelar = (e: Event) => {
      e.preventDefault();
      responder(false);
    };
    d.addEventListener("cancel", cancelar);
    return () => d.removeEventListener("cancel", cancelar);
  }, [responder]);

  function ok() {
    if (p.pedirTexto?.obrigatorio && !texto.trim()) {
      setErro(`Informe: ${p.pedirTexto.rotulo.toLowerCase()}.`);
      return;
    }
    responder({ texto: texto.trim() });
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="janela-titulo"
      className="janela m-auto w-[calc(100%-2rem)] max-w-md rounded-[10px] border-0 bg-superficie p-0 text-texto shadow-[var(--sombra)]"
      onClick={(e) => {
        if (e.target === ref.current) responder(false); // clique fora
      }}
    >
      <form
        method="dialog"
        noValidate
        className="space-y-3 p-5"
        onSubmit={(e) => {
          e.preventDefault();
          ok();
        }}
      >
        <div className={cx("flex size-11 items-center justify-center rounded-full", p.perigo ? "bg-perigo-fundo text-perigo" : "bg-marca-suave text-marca")}>
          {p.perigo ? <AlertTriangle className="size-5" aria-hidden /> : <Info className="size-5" aria-hidden />}
        </div>
        <h2 id="janela-titulo" className="text-lg font-bold leading-snug">
          {p.titulo}
        </h2>
        {p.texto ? <div className="text-sm leading-relaxed text-texto-suave">{p.texto}</div> : null}
        {p.pedirTexto ? (
          <label className="block">
            <span className="mb-1 block text-sm font-semibold">{p.pedirTexto.rotulo}</span>
            <input
              autoFocus
              value={texto}
              onChange={(e) => {
                setTexto(e.target.value);
                setErro(null);
              }}
              placeholder={p.pedirTexto.placeholder}
              aria-invalid={erro ? true : undefined}
              className={cx(
                "min-h-11 w-full rounded-xl border bg-superficie px-3 text-base outline-none focus:border-marca focus:ring-2 focus:ring-marca/25",
                erro ? "border-perigo" : "border-borda-forte",
              )}
            />
            {erro ? <span className="mt-1 block text-sm text-perigo">{erro}</span> : null}
          </label>
        ) : null}
        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => responder(false)}
            className="min-h-11 rounded-xl border border-borda-forte bg-superficie px-4 text-sm font-semibold hover:bg-superficie-2"
          >
            {p.cancelar ?? "Voltar"}
          </button>
          <button
            type="submit"
            autoFocus={!p.pedirTexto}
            className={cx("min-h-11 rounded-xl px-4 text-sm font-semibold text-white", p.perigo ? "bg-perigo hover:opacity-90" : "bg-marca hover:bg-marca-forte")}
          >
            {p.botao ?? "Confirmar"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
