"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileText } from "lucide-react";
import { useAvisar } from "@/components/feedback";
import { Aviso, Botao, Cartao } from "@/components/ui";
import { gerarNotaTeste } from "../acoes-nota-fiscal";

interface NotaSistema {
  id: number;
  status: string;
  numero: number | null;
  serie: string;
  valor: number;
  emitidaEm: string | null;
}

const NOME: Record<string, string> = { RASCUNHO: "Rascunho", EMITIDA: "Emitida (teste)", CANCELADA: "Cancelada" };
const moeda = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** Nota fiscal emitida pelo sistema — período de TESTE (Victor, 17/12/2026). */
export function NotasSistema({ pedidoId, notas, podeGerar }: { pedidoId: number; notas: NotaSistema[]; podeGerar: boolean }) {
  const [erro, setErro] = useState("");
  const [ocupado, iniciar] = useTransition();
  const avisar = useAvisar();
  const router = useRouter();
  const temRascunho = notas.some((n) => n.status === "RASCUNHO");
  return (
    <Cartao className="mt-3 space-y-3 p-4">
      <div className="flex items-center gap-2">
        <h2 className="text-[17px] font-semibold">Emitir nota pelo sistema</h2>
        <span className="rounded-full bg-alerta-fundo px-2 py-0.5 text-xs font-semibold text-alerta">TESTE</span>
      </div>
      {notas.length ? (
        <ul className="divide-y divide-borda">
          {notas.map((n) => (
            <li key={n.id}>
              <Link href={`/pedidos/nota/${n.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 text-sm hover:underline">
                <FileText className="size-4 text-texto-suave" />
                <span className="font-semibold">{n.numero ? `NF ${n.numero}-${n.serie}` : "Rascunho"}</span>
                <span>{NOME[n.status] ?? n.status}</span>
                <span className="num ml-auto">{moeda(n.valor)}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-texto-suave">Nenhuma nota gerada. Não vai para a Sefaz (sem valor fiscal).</p>
      )}
      {podeGerar && !temRascunho ? (
        <Botao
          type="button"
          disabled={ocupado}
          onClick={() =>
            iniciar(async () => {
              setErro("");
              const r = await gerarNotaTeste(pedidoId);
              if (r.erro) return setErro(r.erro);
              if (r.ok) avisar(r.ok);
              if (r.id) router.push(`/pedidos/nota/${r.id}`);
            })
          }
        >
          {ocupado ? "Gerando…" : "Gerar nota de teste"}
        </Botao>
      ) : null}
      {erro ? <Aviso tipo="erro">{erro}</Aviso> : null}
    </Cartao>
  );
}
