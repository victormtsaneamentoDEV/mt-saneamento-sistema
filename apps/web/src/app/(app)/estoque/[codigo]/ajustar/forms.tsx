"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useAvisar, useConfirmar } from "@/components/feedback";
import { Aviso, Botao, Campo, Cartao } from "@/components/ui";
import { moeda } from "@/lib/formato";
import { novoValor, salvarCadastro } from "./acoes";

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
