import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { lerConfigResultado } from "@mt-saneamento/regras";
import { Aviso, Cartao, Titulo } from "@/components/ui";
import { veCusto } from "@/lib/papeis";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { UFS } from "./ufs";
import { FormImpostos } from "./form";

export const metadata: Metadata = { title: "Impostos e custos" };
export const dynamic = "force-dynamic";

export default async function Impostos() {
  const s = await exigirSessaoAtiva();
  if (!veCusto(s.papel)) redirect("/mais");
  const { data } = await (await clienteServidor()).from("configuracoes").select("chave, valor").in("chave", ["resultado_liquido", "icms_interno_uf"]);
  const m = new Map((data ?? []).map((c) => [c.chave, c.valor]));
  const uf = (m.get("icms_interno_uf") ?? {}) as Record<string, number>;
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
      <Cartao className="p-4">
        <FormImpostos cfg={lerConfigResultado(m.get("resultado_liquido"))} uf={uf} ufs={UFS} pode={s.papel === "admin"} />
      </Cartao>
    </>
  );
}
