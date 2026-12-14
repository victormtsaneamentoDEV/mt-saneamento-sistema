import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { lerConfigResultado } from "@mt-saneamento/regras";
import { Aviso, Cartao, Titulo } from "@/components/ui";
import { veCusto } from "@/lib/papeis";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { UFS } from "./ufs";
import { FormImpostos } from "./form";
import { FormMeta } from "./form-meta";
import { FormPrazos } from "./form-prazos";
import { lerPrazos } from "./acoes";
import { lerMeta } from "@/lib/meta";

export const metadata: Metadata = { title: "Impostos e custos" };
export const dynamic = "force-dynamic";

export default async function Impostos() {
  const s = await exigirSessaoAtiva();
  if (!veCusto(s.papel)) redirect("/mais");
  const { data } = await (await clienteServidor()).from("configuracoes").select("chave, valor").in("chave", ["resultado_liquido", "icms_interno_uf", "fcp_uf", "meta_mensal", "prazos_pedido"]);
  const m = new Map((data ?? []).map((c) => [c.chave, c.valor]));
  const uf = (m.get("icms_interno_uf") ?? {}) as Record<string, number>;
  const fcp = (m.get("fcp_uf") ?? {}) as Record<string, number>;
  return (
    <>
      <Titulo voltar="/mais">Impostos e custos</Titulo>
      <p className="mb-4 text-sm text-texto-suave">
        Percentuais somados no preço dos orçamentos novos e usados no <strong className="text-texto">Resultado líquido</strong>, sempre sobre o
        valor da nota de venda. A comissão do vendedor é escolhida em cada orçamento.
      </p>
      {s.papel !== "admin" ? (
        <div className="mb-4">
          <Aviso>Só o administrador altera estes valores.</Aviso>
        </div>
      ) : null}
      <h2 className="mb-2 text-[17px] font-semibold">Meta do mês</h2>
      <p className="mb-3 text-sm text-texto-suave">
        Aparece no Início (Admin e Gerente) e ao lado do lucro de cada orçamento. O que passar da meta de lucro vira “gordura” para negociar.
      </p>
      <Cartao className="mb-6 p-4">
        <FormMeta meta={lerMeta(m.get("meta_mensal"))} pode={s.papel === "admin"} />
      </Cartao>
      <h2 className="mb-2 text-[17px] font-semibold">Prazos dos pedidos</h2>
      <p className="mb-3 text-sm text-texto-suave">
        Pedido parado além do prazo avisa no celular o setor da etapa (e o vendedor, Gerente e Admin), uma vez. O aviso sai todo dia útil às 7h40.
      </p>
      <Cartao className="mb-6 p-4">
        <FormPrazos prazos={await lerPrazos(m.get("prazos_pedido"))} pode={s.papel === "admin"} />
      </Cartao>
      <h2 className="mb-2 text-[17px] font-semibold">Impostos e custos</h2>
      <Cartao className="p-4">
        <FormImpostos cfg={lerConfigResultado(m.get("resultado_liquido"))} uf={uf} fcp={fcp} ufs={UFS} pode={s.papel === "admin"} />
      </Cartao>
    </>
  );
}
