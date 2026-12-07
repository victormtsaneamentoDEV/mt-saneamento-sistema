import type { Metadata } from "next";
import Link from "next/link";
import { BarChart3, Factory, Package } from "lucide-react";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { CabecalhoPainel } from "./componentes";

export const metadata: Metadata = { title: "Painéis para TV" };

export default async function EscolherPainel() {
  const s = await exigirSessaoAtiva();
  const paineis = [
    ...(["admin", "gerente", "leitura"].includes(s.papel)
      ? [{ href: "/painel/diretoria", titulo: "Diretoria", detalhe: "Vendas, orçamentos, pedidos e estoque", icone: BarChart3 }]
      : []),
    { href: "/painel/fabrica", titulo: "Fábrica", detalhe: "Tubos e tocos a fabricar, por prazo de entrega", icone: Factory },
    { href: "/painel/estoque", titulo: "Estoque", detalhe: "Pedidos a separar por prazo, enviados e compras chegando", icone: Package },
  ];
  return (
    <>
      <CabecalhoPainel titulo="Painéis para TV" subtitulo="Escolha o painel desta tela. Ele atualiza sozinho a cada minuto." />
      <div className="grid gap-5 md:grid-cols-3">
        {paineis.map(({ href, titulo, detalhe, icone: Icone }) => (
          <Link key={href} href={href} className="rounded-[10px] border border-borda bg-superficie p-8 hover:border-epoxi">
            <Icone className="size-12 text-epoxi" aria-hidden />
            <p className="mt-4 text-3xl font-bold">{titulo}</p>
            <p className="mt-2 text-lg text-texto-suave">{detalhe}</p>
          </Link>
        ))}
      </div>
      <p className="mt-8 text-base text-texto-suave">
        Dica: na TV, entre com um usuário &quot;Só leitura&quot; do setor, abra o painel e deixe o navegador em tela cheia (F11).
        Toque na logo para voltar a esta escolha.
      </p>
    </>
  );
}
