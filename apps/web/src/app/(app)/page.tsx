import Link from "next/link";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { resumoEstoque } from "@/lib/estoque";
import { inteiro, moeda } from "@/lib/formato";
import { Cartao, cx } from "@/components/ui";

export const dynamic = "force-dynamic";

function Indicador({ rotulo, valor, href, tom }: { rotulo: string; valor: string; href: string; tom?: "perigo" | "alerta" | "neutro" }) {
  return (
    <Link href={href} className="block">
      <Cartao className="h-full p-4 transition hover:border-marca">
        <p className="text-xs font-medium text-texto-suave">{rotulo}</p>
        <p
          className={cx(
            "num mt-1 text-2xl font-bold",
            tom === "perigo" && "text-perigo",
            tom === "alerta" && "text-alerta",
            tom === "neutro" && "text-neutro",
          )}
        >
          {valor}
        </p>
      </Cartao>
    </Link>
  );
}

export default async function Inicio() {
  const [s, r] = await Promise.all([exigirSessaoAtiva(), resumoEstoque()]);
  return (
    <>
      <p className="text-sm text-texto-suave">Olá, {s.nome.split(" ")[0]} 👋</p>
      <h1 className="mb-5 text-2xl font-bold tracking-tight">Resumo do estoque</h1>

      {r.ve_custo ? (
        <Cartao className="mb-3 bg-gradient-to-br from-marca to-marca-forte p-5 text-sobre-marca">
          <p className="text-sm opacity-90">Valor em estoque (custo com IPI)</p>
          <p className="num mt-1 text-3xl font-bold">{moeda(r.valor)}</p>
          <p className="num mt-1 text-sm opacity-90">{inteiro(r.unidades)} unidades</p>
        </Cartao>
      ) : (
        <Cartao className="mb-3 p-5">
          <p className="text-sm text-texto-suave">Unidades em estoque</p>
          <p className="num mt-1 text-3xl font-bold">{inteiro(r.unidades)}</p>
        </Cartao>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Indicador rotulo="Com estoque" valor={inteiro(r.com_estoque)} href="/estoque?filtro=OK" />
        <Indicador rotulo="Para repor (≤ mínimo)" valor={inteiro(r.repor)} href="/estoque?filtro=REPOR" tom="alerta" />
        <Indicador rotulo="Zerados" valor={inteiro(r.zerados)} href="/estoque?filtro=ZERADO" tom="neutro" />
        <Indicador rotulo="Saldo negativo" valor={inteiro(r.negativos)} href="/estoque?filtro=NEGATIVO" tom={r.negativos ? "perigo" : undefined} />
      </div>

      <h2 className="mb-2 mt-6 text-sm font-semibold text-texto-suave">Pendências do cadastro</h2>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {r.ve_custo ? <Indicador rotulo="Sem valor unitário" valor={inteiro(r.sem_valor)} href="/mais/pendencias?filtro=SEM_VALOR" tom="alerta" /> : null}
        <Indicador rotulo="Em revisão" valor={inteiro(r.em_revisao)} href="/mais/pendencias?filtro=REVISAO" tom="alerta" />
      </div>
    </>
  );
}
