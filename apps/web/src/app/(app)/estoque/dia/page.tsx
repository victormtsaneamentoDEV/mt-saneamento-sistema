import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Aviso, Cartao, Titulo } from "@/components/ui";
import { dataLonga, ehDataIso, hojeCuiaba, somarDias } from "@/lib/datas";
import { dataHora, qtd } from "@/lib/formato";
import { lancaEstoque } from "@/lib/papeis";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { FormConferir } from "./conferir";
import { plural } from "@/lib/plural";

export const metadata: Metadata = { title: "Conferência do dia" };
export const dynamic = "force-dynamic";

const NOME: Record<string, string> = {
  ENTRADA: "Entrada",
  SAIDA: "Saída",
  AJUSTE_ENTRADA: "Ajuste +",
  AJUSTE_SAIDA: "Ajuste −",
  TRANSF_ENTRADA: "Transf. +",
  TRANSF_SAIDA: "Transf. −",
};
const SAI = new Set(["SAIDA", "AJUSTE_SAIDA", "TRANSF_SAIDA"]);

export default async function Dia({ searchParams }: { searchParams: Promise<{ data?: string }> }) {
  const sp = await searchParams;
  const s = await exigirSessaoAtiva();
  const hoje = hojeCuiaba();
  const dia = ehDataIso(sp.data) && sp.data <= hoje ? sp.data : hoje;
  const supabase = await clienteServidor();
  const [{ data: movs }, { data: confs }] = await Promise.all([
    supabase.rpc("movimentos_do_dia", { dia }),
    supabase.rpc("conferencia_do_dia", { dia }),
  ]);
  const lista = movs ?? [];
  const conf = confs?.[0] ?? null;
  const quemConferiu = conf?.conferido_por_nome ?? "—";
  const novosDepois = conf ? lista.length - conf.movimentos : 0;
  const soma = (f: (t: string) => boolean) => lista.filter((m) => f(m.tipo)).reduce((a, m) => a + Number(m.quantidade), 0);

  return (
    <>
      <Titulo voltar="/estoque">Conferência do dia</Titulo>

      <div className="mb-4 flex items-center justify-between gap-2">
        <Link href={`/estoque/dia?data=${somarDias(dia, -1)}`} aria-label="Dia anterior" className="rounded-xl border border-borda bg-superficie p-2.5">
          <ChevronLeft className="size-5" />
        </Link>
        <p className="font-semibold capitalize">{dia === hoje ? `Hoje · ${dataLonga(dia)}` : dataLonga(dia)}</p>
        {dia < hoje ? (
          <Link href={`/estoque/dia?data=${somarDias(dia, 1)}`} aria-label="Próximo dia" className="rounded-xl border border-borda bg-superficie p-2.5">
            <ChevronRight className="size-5" />
          </Link>
        ) : (
          <span className="size-11" />
        )}
      </div>

      <div className="mb-4 grid grid-cols-3 gap-2 text-center">
        <Cartao className="p-3">
          <p className="text-xs text-texto-suave">Lançamentos</p>
          <p className="num text-xl font-bold">{lista.length}</p>
        </Cartao>
        <Cartao className="p-3">
          <p className="text-xs text-texto-suave">Entradas</p>
          <p className="num text-xl font-bold text-ok">+{qtd(soma((t) => !SAI.has(t)))}</p>
        </Cartao>
        <Cartao className="p-3">
          <p className="text-xs text-texto-suave">Saídas</p>
          <p className="num text-xl font-bold text-perigo">−{qtd(soma((t) => SAI.has(t)))}</p>
        </Cartao>
      </div>

      {conf ? (
        <div className="mb-4">
          <Aviso tipo={novosDepois > 0 ? "erro" : "ok"}>
            Conferido por <strong>{quemConferiu}</strong> em {dataHora(conf.conferido_em)}
            {conf.observacoes ? ` · “${conf.observacoes}”` : ""}
            {novosDepois > 0 ? `. Atenção: ${plural(novosDepois, "lançamento entrou", "lançamentos entraram")} depois da conferência.` : ""}
          </Aviso>
        </div>
      ) : (
        <div className="mb-4">
          <Aviso>Este dia ainda não foi conferido.</Aviso>
        </div>
      )}

      <Cartao className="mb-5 divide-y divide-borda">
        {lista.length ? (
          lista.map((m) => (
            <div key={m.id} className="flex items-start gap-3 px-4 py-3 text-sm">
              <div className="min-w-0 flex-1">
                <Link href={`/estoque/${encodeURIComponent(m.codigo)}`} className="block truncate font-medium hover:underline">
                  {m.descricao}
                </Link>
                <p className="text-xs text-texto-suave">
                  {NOME[m.tipo] ?? m.tipo} · {m.marca} · {dataHora(m.ocorrido_em).slice(-5)} · {m.autor}
                </p>
                {m.motivo || m.documento ? <p className="text-xs text-texto-suave">{[m.motivo, m.documento].filter(Boolean).join(" · ")}</p> : null}
              </div>
              <span className={`num font-semibold ${SAI.has(m.tipo) ? "text-perigo" : "text-ok"}`}>
                {SAI.has(m.tipo) ? "−" : "+"}
                {qtd(m.quantidade)} <span className="text-xs font-normal text-texto-suave">{m.unidade}</span>
              </span>
            </div>
          ))
        ) : (
          <p className="px-4 py-6 text-center text-sm text-texto-suave">Nenhum lançamento neste dia.</p>
        )}
      </Cartao>

      {lancaEstoque(s.papel) ? <FormConferir dia={dia} jaConferido={Boolean(conf)} /> : null}
    </>
  );
}
