"use client";

import { startTransition, useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { useConfirmar } from "@/components/feedback";
import { SeletorProduto } from "@/components/seletor-produto";
import { Aviso, Botao } from "@/components/ui";
import { cancelarInventario, finalizarInventario } from "../acoes";

export function AdicionarProduto({ inventarioId, jaNaLista }: { inventarioId: number; jaNaLista: string[] }) {
  const router = useRouter();
  return (
    <SeletorProduto
      placeholder="Adicionar produto para contar"
      aoEscolher={(p) => {
        const lista = new Set(jaNaLista);
        lista.add(p.codigo);
        router.replace(`/estoque/inventario/${inventarioId}?contar=${encodeURIComponent([...lista].join(","))}`, { scroll: false });
      }}
    />
  );
}

export function Finalizar({ inventarioId, ajustes }: { inventarioId: number; ajustes: number }) {
  const [estado, acao, enviando] = useActionState(finalizarInventario, {});
  const [certeza, setCerteza] = useState(false);
  return (
    <form action={acao} className="space-y-2">
      <input type="hidden" name="id" value={inventarioId} />
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" checked={certeza} onChange={(e) => setCerteza(e.target.checked)} className="mt-0.5 size-5" />
        <span>Conferi as diferenças. Pode gerar {ajustes === 1 ? "o ajuste" : `os ${ajustes} ajustes`} e fechar o inventário. Isso não dá para desfazer.</span>
      </label>
      {estado.erro ? <Aviso tipo="erro">{estado.erro}</Aviso> : null}
      <Botao type="submit" className="w-full" disabled={!certeza || enviando}>
        {enviando ? "Finalizando…" : "Finalizar inventário"}
      </Botao>
    </form>
  );
}

export function Cancelar({ inventarioId }: { inventarioId: number }) {
  const [estado, acao, enviando] = useActionState(cancelarInventario, {});
  const confirmar = useConfirmar();
  return (
    <form
      action={acao}
      onSubmit={async (e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const ok = await confirmar({
          titulo: "Cancelar este inventário?",
          texto: "As contagens ficam guardadas, mas nenhum ajuste será lançado no estoque.",
          botao: "Cancelar inventário",
          cancelar: "Continuar contando",
          perigo: true,
        });
        if (ok) startTransition(() => acao(fd));
      }}
    >
      <input type="hidden" name="id" value={inventarioId} />
      {estado.erro ? <Aviso tipo="erro">{estado.erro}</Aviso> : null}
      <button type="submit" disabled={enviando} className="w-full py-3 text-sm font-medium text-perigo">
        Cancelar inventário
      </button>
    </form>
  );
}
