import type { Metadata } from "next";
import Link from "next/link";
import { Cartao, Titulo, cx } from "@/components/ui";
import { dataHora } from "@/lib/formato";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { MarcarTodosLidos } from "./marcar";

export const metadata: Metadata = { title: "Avisos" };
export const dynamic = "force-dynamic";

export default async function Avisos() {
  const s = await exigirSessaoAtiva();
  const supabase = await clienteServidor();
  const { data } = await supabase
    .from("notificacoes")
    .select("id, texto, pedido_id, url, lida_em, criado_em")
    .eq("usuario_id", s.usuarioId)
    .order("criado_em", { ascending: false })
    .limit(100);
  const lista = data ?? [];
  const novos = lista.filter((n) => !n.lida_em).length;
  return (
    <>
      <Titulo voltar="/pedidos" acao={novos ? <MarcarTodosLidos /> : null}>
        Avisos
      </Titulo>
      <Cartao className="divide-y divide-borda">
        {lista.length ? (
          lista.map((n) => {
            const conteudo = (
              <>
                <p className={cx("text-sm", !n.lida_em && "font-semibold")}>
                  {!n.lida_em ? <span className="mr-2 inline-block size-2 rounded-full bg-marca align-middle" aria-label="Novo" /> : null}
                  {n.texto}
                </p>
                <p className="text-xs text-texto-suave">{dataHora(n.criado_em)}</p>
              </>
            );
            const destino = n.url ?? (n.pedido_id ? `/pedidos/${n.pedido_id}` : null);
            return destino ? (
              <Link key={n.id} href={destino} className="block px-4 py-3 hover:bg-superficie-2">
                {conteudo}
              </Link>
            ) : (
              <div key={n.id} className="px-4 py-3">
                {conteudo}
              </div>
            );
          })
        ) : (
          <p className="px-4 py-8 text-center text-sm text-texto-suave">Nenhum aviso.</p>
        )}
      </Cartao>
    </>
  );
}
