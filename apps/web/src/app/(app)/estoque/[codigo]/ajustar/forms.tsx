"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useAvisar, useConfirmar } from "@/components/feedback";
import { Aviso, Botao, Campo, Cartao } from "@/components/ui";
import { moeda } from "@/lib/formato";
import { corrigirSaldo, novoValor, salvarCadastro } from "./acoes";

const campo =
  "min-h-11 w-full rounded-xl border border-borda-forte bg-superficie px-3 text-base";

interface Produto {
  id: string;
  codigo: string;
  descricao: string;
  categoriaId: string;
  dn: string;
  pn: string;
  medida: string;
  unidade: string;
  estoqueMinimo: string;
  codigoSap: string;
  multiplicador: string;
  ipi: string;
  ativo: boolean;
  emRevisao: boolean;
  obsRevisao: string;
}

export function FormCadastro({
  produto,
  categorias,
  unidadeTravada,
}: {
  produto: Produto;
  categorias: Array<{ id: number; nome: string }>;
  unidadeTravada: boolean;
}) {
  const [v, setV] = useState(produto);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, iniciar] = useTransition();
  const avisar = useAvisar();
  const confirmar = useConfirmar();
  const router = useRouter();
  const mudou = JSON.stringify(v) !== JSON.stringify(produto);
  const set =
    (k: keyof Produto) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setV({ ...v, [k]: e.target.value });

  return (
    <Cartao className="p-4">
      <form
        noValidate
        className="grid gap-3 sm:grid-cols-2"
        onSubmit={async (e) => {
          e.preventDefault();
          setErro(null);
          if (!v.ativo && produto.ativo) {
            const ok = await confirmar({
              titulo: "Desativar este produto?",
              texto:
                "Ele some das listas, buscas e orçamentos novos. O histórico continua guardado e dá para reativar aqui mesmo.",
              botao: "Desativar",
              perigo: true,
            });
            if (!ok) return;
          }
          iniciar(async () => {
            const r = await salvarCadastro({
              ...v,
              produtoId: produto.id,
              codigo: produto.codigo,
            });
            if (r.erro) setErro(r.erro);
            else {
              avisar(r.ok ?? "Salvo.");
              if (r.codigo && r.codigo !== produto.codigo)
                router.replace(`/estoque/${encodeURIComponent(r.codigo)}/ajustar`);
              else router.refresh();
            }
          });
        }}
      >
        <div className="sm:col-span-2">
          <Campo
            rotulo="Nome (descrição)"
            name="descricao"
            value={v.descricao}
            onChange={set("descricao")}
          />
        </div>
        <label className="block" htmlFor="categoria">
          <span className="mb-1 block text-sm font-medium">Categoria</span>
          <select
            id="categoria"
            value={v.categoriaId}
            onChange={set("categoriaId")}
            className={campo}
          >
            <option value="">Escolha…</option>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
        </label>
        <Campo
          rotulo="Código PAM / SAP (opcional)"
          name="sap"
          value={v.codigoSap}
          onChange={set("codigoSap")}
          autoCapitalize="characters"
          ajuda="Com o código da tabela PAM (ex.: E334188-06), o custo acompanha a tabela nova quando ela é importada."
        />
        <Campo
          rotulo="DN"
          name="dn"
          value={v.dn}
          onChange={set("dn")}
          inputMode="numeric"
          placeholder="ex.: 150"
        />
        <Campo
          rotulo="PN"
          name="pn"
          value={v.pn}
          onChange={set("pn")}
          inputMode="numeric"
          placeholder="ex.: 10 ou 10/16 (vazio em JGS)"
        />
        <Campo
          rotulo="Medida"
          name="medida"
          value={v.medida}
          onChange={set("medida")}
          placeholder="ex.: DN 150 ou 100X50"
        />
        <label className="block" htmlFor="unidade">
          <span className="mb-1 block text-sm font-medium">Unidade</span>
          <select
            id="unidade"
            value={v.unidade}
            onChange={set("unidade")}
            disabled={unidadeTravada}
            className={campo}
          >
            <option value="UN">UN</option>
            <option value="M">M</option>
            <option value="MM">MM</option>
          </select>
          {unidadeTravada ? (
            <span className="mt-1 block text-xs text-texto-suave">
              Já tem lançamentos: a unidade não muda.
            </span>
          ) : null}
        </label>
        <Campo
          rotulo="Multiplicador do preço (opcional)"
          name="multiplicador"
          value={v.multiplicador}
          onChange={set("multiplicador")}
          inputMode="decimal"
          placeholder="vazio = o do orçamento (1,5)"
          ajuda="Vale só para orçamentos sem 'Somar impostos… nos preços' (os anteriores a 13/11). Nos novos, o preço vem dos encargos e do lucro de 10%."
        />
        <Campo
          rotulo="IPI (%)"
          name="ipi"
          value={v.ipi}
          onChange={set("ipi")}
          inputMode="decimal"
          ajuda="Tubos e conexões 3,25 · parafusos 6,5 · anéis 5,2 · válvulas 0. Só muda a divisão sem IPI / IPI na proposta (o preço final é o mesmo)."
        />
        <Campo
          rotulo="Estoque mínimo"
          name="minimo"
          value={v.estoqueMinimo}
          onChange={set("estoqueMinimo")}
          inputMode="decimal"
          ajuda="Abaixo ou igual a isto, aparece em “Repor”. Zero = não avisa."
        />
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input
            type="checkbox"
            className="size-5"
            checked={v.ativo}
            onChange={(e) => setV({ ...v, ativo: e.target.checked })}
          />
          Produto ativo (aparece nas listas e orçamentos)
        </label>
        <label className="flex items-start gap-2 text-sm sm:col-span-2">
          <input
            type="checkbox"
            className="mt-0.5 size-5"
            checked={v.emRevisao}
            onChange={(e) => setV({ ...v, emRevisao: e.target.checked })}
          />
          <span>
            Em revisão (fica fora da lista do estoque; aparece só em Mais → Pendências do cadastro)
            {produto.emRevisao && produto.obsRevisao ? <span className="block text-xs text-texto-suave">Motivo: {produto.obsRevisao}</span> : null}
          </span>
        </label>
        {erro ? (
          <div className="sm:col-span-2">
            <Aviso tipo="erro">{erro}</Aviso>
          </div>
        ) : null}
        <div className="sm:col-span-2">
          <Botao type="submit" disabled={ocupado || !mudou}>
            {ocupado ? "Salvando…" : "Salvar cadastro"}
          </Botao>
        </div>
      </form>
    </Cartao>
  );
}

export function FormValor({
  produtoId,
  codigo,
  atual,
}: {
  produtoId: string;
  codigo: string;
  atual: number | null;
}) {
  const [valor, setValor] = useState("");
  const [motivo, setMotivo] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, iniciar] = useTransition();
  const avisar = useAvisar();
  const router = useRouter();
  return (
    <Cartao className="p-4">
      <form
        noValidate
        className="grid gap-3 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          setErro(null);
          iniciar(async () => {
            const r = await novoValor({ produtoId, codigo, valor, motivo });
            if (r.erro) setErro(r.erro);
            else {
              avisar(r.ok ?? "Salvo.");
              setValor("");
              setMotivo("");
              router.refresh();
            }
          });
        }}
      >
        <p className="text-sm sm:col-span-2">
          Valor atual:{" "}
          <strong className="num">
            {atual === null ? "sem valor" : moeda(atual)}
          </strong>
        </p>
        <Campo
          rotulo="Novo valor (R$, com IPI)"
          name="valor"
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          inputMode="decimal"
          placeholder="0,00"
        />
        <Campo
          rotulo="De onde veio o valor"
          name="motivo"
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          placeholder="ex.: tabela PAM 09/2026, orçamento CBI 5642"
        />
        {erro ? (
          <div className="sm:col-span-2">
            <Aviso tipo="erro">{erro}</Aviso>
          </div>
        ) : null}
        <div className="sm:col-span-2">
          <Botao type="submit" disabled={ocupado || !valor.trim()}>
            {ocupado ? "Salvando…" : "Salvar novo valor"}
          </Botao>
          <p className="mt-2 text-xs text-texto-suave">
            O valor antigo não é apagado: fica no histórico abaixo, com a data e
            quem alterou.
          </p>
        </div>
      </form>
    </Cartao>
  );
}

/** Corrigir o saldo marca a marca: digita o saldo certo; o sistema lança a diferença como ajuste com o motivo. */
export function FormSaldo({
  produtoId,
  codigo,
  unidade,
  saldos,
  marcas,
}: {
  produtoId: string;
  codigo: string;
  unidade: string;
  saldos: Array<{ marcaId: number; nome: string; saldo: number }>;
  marcas: Array<{ id: number; nome: string }>;
}) {
  const fmt = (n: number) => String(n).replace(".", ",");
  const inicial = saldos.map((x) => ({ ...x, novo: fmt(x.saldo) }));
  const [linhas, setLinhas] = useState(inicial);
  const [motivo, setMotivo] = useState("");
  const [extra, setExtra] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, iniciar] = useTransition();
  const avisar = useAvisar();
  const router = useRouter();
  const num = (t: string) => Number(t.replace(/\./g, "").replace(",", ".").trim() || "0");
  const mudancas = linhas.filter((l) => Number.isFinite(num(l.novo)) && num(l.novo) !== l.saldo);
  const total = linhas.reduce((a, l) => a + (Number.isFinite(num(l.novo)) ? num(l.novo) : 0), 0);
  const livres = marcas.filter((m) => !linhas.some((l) => l.marcaId === m.id));
  return (
    <Cartao className="p-4">
      <form
        noValidate
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          setErro(null);
          if (!mudancas.length) return setErro("Nenhum saldo mudou.");
          if (motivo.trim().length < 3) return setErro("Escreva o motivo (ex.: recontagem de 23/11).");
          iniciar(async () => {
            const r = await corrigirSaldo({ produtoId, codigo, motivo, saldos: mudancas.map((l) => ({ marcaId: l.marcaId, saldo: l.novo })) });
            if (r.erro) setErro(r.erro);
            else {
              avisar(r.ok ?? "Saldo corrigido.");
              setMotivo("");
              router.refresh();
            }
          });
        }}
      >
        <div className="divide-y divide-borda rounded-xl border border-borda">
          {linhas.map((l, i) => {
            const n = num(l.novo);
            const dif = Number.isFinite(n) ? n - l.saldo : NaN;
            return (
              <div key={l.marcaId} className="flex items-center gap-3 px-3 py-2">
                <span className="min-w-0 flex-1 text-sm font-medium">{l.nome}</span>
                <span className="num w-20 text-right text-xs text-texto-suave">hoje {fmt(l.saldo)}</span>
                <input
                  aria-label={`Saldo certo de ${l.nome}`}
                  value={l.novo}
                  inputMode="decimal"
                  onChange={(e) => setLinhas(linhas.map((x, k) => (k === i ? { ...x, novo: e.target.value } : x)))}
                  className="num min-h-11 w-24 rounded-xl border border-borda-forte bg-superficie px-2 text-right"
                />
                <span className={`num w-14 text-right text-xs font-semibold ${dif > 0 ? "text-ok" : dif < 0 ? "text-perigo" : "text-texto-suave"}`}>
                  {Number.isNaN(dif) ? "?" : dif === 0 ? "—" : `${dif > 0 ? "+" : ""}${fmt(dif)}`}
                </span>
              </div>
            );
          })}
          {!linhas.length ? <p className="px-3 py-3 text-sm text-texto-suave">Sem saldo em nenhuma marca. Escolha a marca abaixo.</p> : null}
        </div>
        {livres.length ? (
          <div className="flex gap-2">
            <select value={extra} onChange={(e) => setExtra(e.target.value)} aria-label="Pôr saldo em outra marca" className={campo}>
              <option value="">Pôr saldo em outra marca…</option>
              {livres.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nome}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!extra}
              onClick={() => {
                const m = marcas.find((x) => String(x.id) === extra);
                if (m) setLinhas([...linhas, { marcaId: m.id, nome: m.nome, saldo: 0, novo: "" }]);
                setExtra("");
              }}
              className="min-h-11 shrink-0 rounded-xl border border-borda-forte px-3 text-sm font-semibold disabled:opacity-50"
            >
              Incluir
            </button>
          </div>
        ) : null}
        <p className="num text-sm">
          Total depois: <b>{fmt(total)} {unidade}</b>
        </p>
        <Campo rotulo="Motivo (obrigatório)" name="motivo_saldo" value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="ex.: recontagem de 23/11" />
        {erro ? <Aviso tipo="erro">{erro}</Aviso> : null}
        <Botao type="submit" className="w-full" disabled={ocupado || !mudancas.length}>
          {ocupado ? "Salvando…" : `Corrigir saldo${mudancas.length ? ` (${mudancas.length} ${mudancas.length === 1 ? "marca" : "marcas"})` : ""}`}
        </Botao>
        <p className="text-xs text-texto-suave">A diferença vira ajuste (+/−) com o motivo e fica no histórico do produto. Para trocar a marca, ponha 0 numa e o saldo na outra.</p>
      </form>
    </Cartao>
  );
}
