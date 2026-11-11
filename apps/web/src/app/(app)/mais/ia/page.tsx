import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Aviso, Cartao, Titulo } from "@/components/ui";
import { lerConfigIa } from "@/lib/ia/opcoes";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { FormIa } from "./form";

export const metadata: Metadata = { title: "Inteligência artificial" };

export default async function ConfigIa() {
  const s = await exigirSessaoAtiva();
  if (s.papel !== "admin") redirect("/mais");
  const supabase = await clienteServidor();
  const { data } = await supabase.from("configuracoes").select("chave, valor").in("chave", ["ia_modelo", "ia_esforco"]);
  const m = new Map((data ?? []).map((c) => [c.chave, c.valor]));
  const cfg = lerConfigIa(m.get("ia_modelo"), m.get("ia_esforco"));
  const temChave = !!process.env.ANTHROPIC_API_KEY;
  return (
    <>
      <Titulo voltar="/mais">Inteligência artificial</Titulo>
      {temChave ? null : (
        <div className="mb-4">
          <Aviso tipo="erro">
            A chave da IA ainda não está configurada. Na Vercel: Settings → Environment Variables → <strong>ANTHROPIC_API_KEY</strong> (Production) e depois
            Redeploy.
          </Aviso>
        </div>
      )}
      <Cartao className="mb-4 space-y-3 p-4">
        <h2 className="font-semibold">“Montar com IA” no orçamento</h2>
        <p className="text-sm text-texto-suave">
          A IA lê o pedido do cliente e monta um rascunho com os itens das tabelas, do estoque e tubos fabricados. Ela só sugere: o vendedor confere e adiciona.
        </p>
        <FormIa modelo={cfg.modelo} esforco={cfg.esforco} />
      </Cartao>
      <Cartao className="space-y-2 p-4 text-sm text-texto-suave">
        <h2 className="font-semibold text-texto">Custo</h2>
        <p>
          Cobrado por uso na conta da Anthropic (console.anthropic.com → Usage). O Haiku 5.5 custa centavos por pedido; o Opus 5.5 é umas 40 vezes mais caro.
          Esforço maior deixa a leitura mais caprichosa, mas mais lenta e um pouco mais cara.
        </p>
      </Cartao>
    </>
  );
}
