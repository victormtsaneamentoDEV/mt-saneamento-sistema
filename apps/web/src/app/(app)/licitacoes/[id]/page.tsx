import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Download, ExternalLink } from "lucide-react";
import { Painel, Titulo, cx } from "@/components/ui";
import { CHECKLIST_PADRAO, LINK_PACOTE, hojeCuiaba, situacaoDocumento } from "@/lib/documentos";
import { dataHora, moeda, qtd } from "@/lib/formato";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { FormAcompanhamento } from "./form";

export const metadata: Metadata = { title: "Acompanhar licitação" };
export const dynamic = "force-dynamic";

interface ItemBateu {
  descricao?: string;
  quantidade?: number;
  unidade?: string;
}

export default async function AcompanharLicitacao({ params }: { params: Promise<{ id: string }> }) {
  const s = await exigirSessaoAtiva();
  if (!["admin", "gerente", "vendas"].includes(s.papel)) redirect("/");
  const id = Number((await params).id);
  if (!(id > 0)) notFound();
  const supabase = await clienteServidor();
  const [{ data: l }, { data: docs }] = await Promise.all([
    supabase
      .from("licitacoes")
      .select("id, cnpj, ano, sequencial, orgao, unidade, municipio, uf, modalidade, objeto, valor_estimado, encerramento, link_origem, itens, palavras, andamento, checklist, anotacoes")
      .eq("id", id)
      .maybeSingle(),
    supabase.from("documentos_empresa").select("nome, validade"),
  ]);
  if (!l) notFound();
  const hoje = hojeCuiaba();
  const vencidos = (docs ?? []).filter((d) => situacaoDocumento(d.validade, hoje) === "vencido");
  const vencendo = (docs ?? []).filter((d) => situacaoDocumento(d.validade, hoje) === "vencendo");
  const lista = Array.isArray(l.checklist) && l.checklist.length ? (l.checklist as Array<{ texto: string; feito: boolean }>) : CHECKLIST_PADRAO.map((texto) => ({ texto, feito: false }));
  const itens = (Array.isArray(l.itens) ? l.itens : []) as ItemBateu[];
  const encerrada = l.encerramento && new Date(l.encerramento).getTime() < Date.now();

  return (
    <>
      <Titulo voltar="/licitacoes" subtitulo={`${l.unidade || l.orgao} · ${l.municipio}/${l.uf} · ${l.modalidade}`}>
        Acompanhar licitação
      </Titulo>

      <Painel titulo="Edital" className="mb-4">
        <div className="space-y-2 p-4 text-sm md:p-[18px]">
          <p className="font-semibold">{l.objeto}</p>
          <p className={cx(encerrada ? "text-texto-suave" : "font-medium")}>
            {l.encerramento ? `${encerrada ? "Encerrou" : "Propostas até"} ${dataHora(l.encerramento)}` : "Sem data de encerramento"} · estimado{" "}
            <span className="num">{Number(l.valor_estimado) > 0 ? moeda(l.valor_estimado) : "sigiloso / não informado"}</span>
          </p>
          {itens.length ? (
            <ul className="space-y-0.5 rounded-xl bg-superficie-2 p-3 text-xs">
              {itens.map((i, k) => (
                <li key={k} className="flex gap-2">
                  <span className="num shrink-0 text-texto-suave">{i.quantidade !== undefined ? `${qtd(i.quantidade)} ${i.unidade ?? ""}` : ""}</span>
                  <span>{i.descricao}</span>
                </li>
              ))}
            </ul>
          ) : null}
          <div className="flex flex-wrap gap-3">
            <a href={`https://pncp.gov.br/app/editais/${l.cnpj}/${l.ano}/${l.sequencial}`} target="_blank" rel="noopener" className="inline-flex items-center gap-1 font-medium text-marca">
              Ver edital no PNCP <ExternalLink className="size-3.5" aria-hidden />
            </a>
            {l.link_origem ? (
              <a href={l.link_origem} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-marca">
                Sistema de origem <ExternalLink className="size-3.5" aria-hidden />
              </a>
            ) : null}
          </div>
        </div>
      </Painel>

      <Painel titulo="Documentos da empresa" className="mb-4">
        <div className="space-y-2 p-4 text-sm md:p-[18px]">
          {vencidos.length ? <p className="font-semibold text-perigo">Vencidos: {vencidos.map((d) => d.nome).join(", ")}</p> : null}
          {vencendo.length ? <p className="font-semibold text-amber-700 dark:text-amber-300">Vencem em até 15 dias: {vencendo.map((d) => d.nome).join(", ")}</p> : null}
          {!vencidos.length && !vencendo.length ? (
            <p className="text-texto-suave">{docs?.length ? `${docs.length} documentos cadastrados, nenhum vencido.` : "Nenhum documento cadastrado ainda."}</p>
          ) : null}
          <div className="flex flex-wrap gap-3">
            <a href={LINK_PACOTE} download className="inline-flex items-center gap-1 font-semibold text-marca">
              <Download className="size-4" aria-hidden /> Baixar pacote de habilitação
            </a>
            <Link href="/documentos" className="font-medium text-marca">
              Ver / renovar documentos
            </Link>
          </div>
        </div>
      </Painel>

      <Painel titulo="Acompanhamento">
        <div className="p-4 md:p-[18px]">
          <FormAcompanhamento id={l.id} andamento={l.andamento ?? ""} checklist={lista} anotacoes={l.anotacoes ?? ""} />
        </div>
      </Painel>
    </>
  );
}
