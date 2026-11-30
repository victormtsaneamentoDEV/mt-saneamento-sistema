import { cx } from "./ui";

/** Bloco cinza com brilho, no lugar do conteúdo enquanto a página carrega. */
export function Bloco({ className }: { className?: string }) {
  return <div className={cx("esqueleto", className)} aria-hidden />;
}

/**
 * Esqueleto de página de lista (estoque, orçamentos, pedidos): título, busca e linhas.
 * Usado só nas listas, em "(lista)/loading.tsx": um loading.tsx acima das telas de detalhe (orçamento, pedido)
 * atrapalhava a atualização depois de adicionar item (testes e2e falhavam de vez em quando).
 */
export function EsqueletoLista({ linhas = 7 }: { linhas?: number }) {
  return (
    <div role="status" aria-label="Carregando…">
      <Bloco className="mb-5 h-7 w-40" />
      <Bloco className="mb-4 h-11 w-full rounded-xl" />
      <div className="divide-y divide-borda rounded-[10px] border border-borda bg-superficie">
        {Array.from({ length: linhas }, (_, i) => (
          <div key={i} className="flex items-center gap-3 px-4 py-3.5">
            <div className="min-w-0 flex-1 space-y-2">
              <Bloco className={cx("h-4", i % 3 === 0 ? "w-3/4" : i % 3 === 1 ? "w-2/3" : "w-1/2")} />
              <Bloco className="h-3 w-1/3" />
            </div>
            <Bloco className="h-6 w-16 rounded-full" />
          </div>
        ))}
      </div>
      <span className="sr-only">Carregando…</span>
    </div>
  );
}
