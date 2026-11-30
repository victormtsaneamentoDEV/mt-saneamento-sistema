"use client";

import { useActionState, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { CheckCircle2, Upload } from "lucide-react";
import { useConfirmar } from "@/components/feedback";
import { Aviso, Botao, Cartao, cx } from "@/components/ui";
import { moeda, qtd } from "@/lib/formato";
import { plural } from "@/lib/plural";
import type { ItemConferencia } from "@/lib/planilha-estoque";
import { conferirPlanilha, gravarPlanilha, type Resultado } from "./acoes";

const muda = (i: ItemConferencia) => Boolean(i.novo) || (i.diferenca ?? 0) !== 0 || (i.custo !== null && i.custo !== i.custoAtual);

export function ImportarPlanilha() {
  const [estado, acao, lendo] = useActionState(conferirPlanilha, {});
  const [nome, setNome] = useState("");
  const [soMuda, setSoMuda] = useState(true);
  const [gravando, iniciar] = useTransition();
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const confirmar = useConfirmar();
  const c = estado.conferencia;

  const conta = useMemo(() => {
    const it = c?.itens ?? [];
    return {
      entradas: it.filter((i) => (i.diferenca ?? 0) > 0).length,
      saidas: it.filter((i) => (i.diferenca ?? 0) < 0).length,
      iguais: it.filter((i) => i.diferenca === 0).length,
      novos: new Set(it.filter((i) => i.novo).map((i) => i.descricao)).size,
      custos: it.filter((i) => i.custo !== null && i.custo !== i.custoAtual).length,
    };
  }, [c]);
  const visiveis = (c?.itens ?? []).filter((i) => !soMuda || muda(i));

  async function gravar() {
    if (!c) return;
    const ok = await confirmar({
      titulo: "Gravar a planilha no estoque?",
      texto: `${plural(conta.entradas + conta.saidas, "ajuste", "ajustes")} de saldo${c.gravaCusto ? `, ${plural(conta.custos, "custo", "custos")} e ${plural(conta.novos, "produto novo", "produtos novos")}` : ""}. O saldo fica igual ao que foi contado. Fica tudo no histórico com o motivo "Planilha do estoque".`,
      botao: "Gravar",
    });
    if (!ok) return;
    iniciar(async () => {
      setResultado(
        await gravarPlanilha({
          arquivo: c.arquivo,
          hash: c.hash,
          itens: c.itens.map((i) => ({ produtoId: i.produtoId, novo: i.novo, marcaId: i.marcaId, contado: i.contado, custo: i.custo })),
        }),
      );
    });
  }

  if (resultado?.resumo) {
    const r = resultado.resumo;
    return (
      <Cartao className="p-5 text-center">
        <CheckCircle2 className="mx-auto mb-2 size-10 text-ok" aria-hidden />
        <p className="text-lg font-semibold">Planilha gravada</p>
        <p className="mt-1 text-sm text-texto-suave">
          {plural(r.ajustes_entrada, "ajuste de entrada", "ajustes de entrada")} · {plural(r.ajustes_saida, "ajuste de saída", "ajustes de saída")} ·{" "}
          {plural(r.sem_diferenca, "item já batia", "itens já batiam")}
          {r.custos ? ` · ${plural(r.custos, "custo atualizado", "custos atualizados")}` : ""}
          {r.produtos_novos ? ` · ${plural(r.produtos_novos, "produto cadastrado", "produtos cadastrados")}` : ""}
        </p>
        <Link href="/estoque" className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-marca px-4 text-sm font-semibold text-sobre-marca">
          Ver o estoque
        </Link>
      </Cartao>
    );
  }

  return (
    <div className="space-y-4">
      <form action={acao} className="space-y-3" onSubmit={() => setResultado(null)}>
        <label className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-[10px] border-2 border-dashed border-borda bg-superficie p-4 text-center hover:border-marca">
          <Upload className="size-6 text-marca" aria-hidden />
          <span className="text-sm font-medium">{nome || "Escolher a planilha do estoque (.xlsx)"}</span>
          <span className="text-xs text-texto-suave">Código ou descrição, marca e quantidade contada. Custo é opcional.</span>
          <input
            type="file"
            name="arquivo"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            className="sr-only"
            onChange={(e) => setNome(e.target.files?.[0]?.name ?? "")}
          />
        </label>
        {estado.erro ? <Aviso tipo="erro">{estado.erro}</Aviso> : null}
        <Botao type="submit" variante={c ? "secundario" : "primario"} className="w-full" disabled={!nome || lendo}>
          {lendo ? "Lendo a planilha…" : c ? "Ler de novo" : "Conferir a planilha"}
        </Botao>
      </form>

      {c ? (
        <>
          <Cartao className="p-4">
            <p className="text-sm">
              <strong>{c.arquivo}</strong>
              {c.aba ? <span className="text-texto-suave"> · aba {c.aba}</span> : null}
            </p>
            <p className="mt-1 text-xs text-texto-suave">
              Colunas lidas: {Object.entries(c.colunas).map(([k, v]) => `${k} = "${v}"`).join(" · ")}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2 text-center text-sm sm:grid-cols-4">
              <Numero rotulo="Entram" valor={conta.entradas} cor="text-ok" />
              <Numero rotulo="Saem" valor={conta.saidas} cor="text-perigo" />
              <Numero rotulo="Já batem" valor={conta.iguais} />
              {c.gravaCusto ? <Numero rotulo="Custos / novos" valor={`${conta.custos} / ${conta.novos}`} /> : <Numero rotulo="Recusadas" valor={c.rejeitadas.length} />}
            </div>
          </Cartao>

          {c.avisos.map((a) => (
            <Aviso key={a}>{a}</Aviso>
          ))}
          {c.rejeitadas.length ? (
            <details className="rounded-[10px] border border-alerta/40 bg-alerta-fundo p-4 text-sm" open={c.rejeitadas.length <= 10}>
              <summary className="cursor-pointer font-semibold text-alerta">
                {plural(c.rejeitadas.length, "linha não entra", "linhas não entram")} (o resto pode ser gravado)
              </summary>
              <ul className="mt-2 space-y-1">
                {c.rejeitadas.map((r) => (
                  <li key={`${r.aba}-${r.linha}-${r.motivo}`}>
                    <span className="num font-semibold">
                      {r.aba ? `${r.aba}, linha` : "Linha"} {r.linha}:
                    </span>{" "}
                    {r.motivo}
                  </li>
                ))}
              </ul>
            </details>
          ) : null}

          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={soMuda} onChange={(e) => setSoMuda(e.target.checked)} className="size-4" />
            Mostrar só o que muda
          </label>
          <div className="overflow-x-auto rounded-[10px] border border-borda bg-superficie">
            <table className="w-full min-w-[640px] border-collapse text-sm">
              <thead>
                <tr className="text-left text-xs text-texto-suave">
                  <th className="px-3 py-2.5">Produto</th>
                  <th className="px-3 py-2.5">Marca</th>
                  <th className="px-3 py-2.5 text-right">Sistema</th>
                  <th className="px-3 py-2.5 text-right">Contado</th>
                  <th className="px-3 py-2.5 text-right">Ajuste</th>
                  {c.gravaCusto ? <th className="px-3 py-2.5 text-right">Custo</th> : null}
                </tr>
              </thead>
              <tbody>
                {visiveis.map((i) => (
                  <tr key={`${i.produtoId ?? i.descricao}|${i.marcaId}`} className="border-t border-borda">
                    <td className="px-3 py-2">
                      <span className="block font-medium">{i.descricao}</span>
                      <span className="text-xs text-texto-suave">
                        {i.codigo} · {i.linhas.length === 1 && !/ /.test(i.linhas[0]!) ? "linha " : ""}{i.linhas.join(", ")}
                        {i.novo ? <span className="ml-1 rounded-full bg-marca px-1.5 py-0.5 text-[10px] font-bold text-sobre-marca">NOVO</span> : null}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-xs">{i.marca ?? "—"}</td>
                    <td className="num px-3 py-2 text-right">{i.saldoAtual === null ? "—" : qtd(i.saldoAtual)}</td>
                    <td className="num px-3 py-2 text-right font-semibold">{i.contado === null ? "—" : qtd(i.contado)}</td>
                    <td
                      className={cx(
                        "num px-3 py-2 text-right font-semibold",
                        (i.diferenca ?? 0) > 0 && "text-ok",
                        (i.diferenca ?? 0) < 0 && "text-perigo",
                      )}
                    >
                      {i.diferenca === null ? "—" : i.diferenca === 0 ? "ok" : `${i.diferenca > 0 ? "+" : ""}${qtd(i.diferenca)}`}
                    </td>
                    {c.gravaCusto ? (
                      <td className="num px-3 py-2 text-right text-xs">
                        {i.custo === null ? (
                          <span className="text-texto-suave">{moeda(i.custoAtual)}</span>
                        ) : i.custo === i.custoAtual ? (
                          moeda(i.custo)
                        ) : (
                          <>
                            <span className="text-texto-suave line-through">{moeda(i.custoAtual)}</span> <strong>{moeda(i.custo)}</strong>
                          </>
                        )}
                      </td>
                    ) : null}
                  </tr>
                ))}
                {!visiveis.length ? (
                  <tr>
                    <td colSpan={6} className="px-3 py-6 text-center text-texto-suave">
                      Nada muda: o estoque já bate com a planilha.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
          {resultado?.erro ? <Aviso tipo="erro">{resultado.erro}</Aviso> : null}
          <Botao className="w-full" disabled={gravando || !c.itens.length} onClick={gravar}>
            {gravando ? "Gravando…" : "Gravar no estoque"}
          </Botao>
        </>
      ) : null}
    </div>
  );
}

function Numero({ rotulo, valor, cor }: { rotulo: string; valor: number | string; cor?: string }) {
  return (
    <div className="rounded-xl bg-superficie-2 px-2 py-2">
      <p className={cx("num text-xl font-bold", cor)}>{valor}</p>
      <p className="text-xs text-texto-suave">{rotulo}</p>
    </div>
  );
}
