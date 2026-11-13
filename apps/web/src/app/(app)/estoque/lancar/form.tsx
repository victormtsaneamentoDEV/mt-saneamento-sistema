"use client";

import { useActionState, useMemo, useRef, useState } from "react";
import { Escolha } from "@/components/escolha";
import { Aviso, Botao, Campo } from "@/components/ui";
import { qtd } from "@/lib/formato";
import {
  exigeMotivo,
  marcaSugerida,
  MOTIVOS_RAPIDOS,
  TIPOS_LANCAMENTO,
  type TipoLancamento,
} from "@/lib/quantidade";
import { lancar } from "../acoes";

export interface ProdutoForm {
  id: string;
  codigo: string;
  descricao: string;
  unidade: string;
  saldo: number;
  porMarca: Record<string, number>;
}

export function FormLancamento({
  produto,
  marcas,
  tipoInicial,
  marcaInicial = null,
}: {
  produto: ProdutoForm;
  marcas: Array<{ id: number; nome: string }>;
  tipoInicial: TipoLancamento;
  /** Marca escolhida no filtro do estoque (vem pré-selecionada). */
  marcaInicial?: number | null;
}) {
  const [estado, acao, enviando] = useActionState(lancar, {});
  const [tipo, setTipo] = useState<TipoLancamento>(tipoInicial);
  const [marca, setMarca] = useState<number | null>(() => marcaInicial ?? marcaSugerida(tipoInicial, marcas, produto.porMarca));
  const [destino, setDestino] = useState<number | null>(null);
  const [motivo, setMotivo] = useState("");
  // Campos controlados: o React limpa campos não controlados depois de cada envio.
  const [quantidade, setQuantidade] = useState("");
  const [documento, setDocumento] = useState("");
  const fracionado = produto.unidade !== "UN";

  // A confirmação de saldo negativo vale só para os mesmos tipo/marca/quantidade que geraram o aviso.
  const assinatura = `${tipo}|${marca}|${destino}|${quantidade}`;
  const enviada = useRef("");
  const pedirConfirmacao = Boolean(estado.confirmarNegativo) && enviada.current === assinatura;

  const opcoesMarca = useMemo(
    () =>
      marcas.map((m) => {
        const s = produto.porMarca[m.nome] ?? 0;
        return { valor: m.id, rotulo: m.nome, detalhe: `${qtd(s)} ${produto.unidade}`, alerta: s < 0 };
      }),
    [marcas, produto],
  );

  function mudarTipo(t: TipoLancamento) {
    setTipo(t);
    setMarca(marcaInicial ?? marcaSugerida(t, marcas, produto.porMarca));
    setDestino(null);
  }

  return (
    // noValidate: as mensagens vêm do servidor, sempre em português.
    <form action={acao} onSubmit={() => (enviada.current = assinatura)} noValidate className="space-y-5">
      <input type="hidden" name="produto_id" value={produto.id} />
      <input type="hidden" name="codigo" value={produto.codigo} />
      <input type="hidden" name="tipo" value={tipo} />
      {pedirConfirmacao ? <input type="hidden" name="confirmar_negativo" value="sim" /> : null}

      <Escolha rotulo="Tipo" opcoes={TIPOS_LANCAMENTO} valor={tipo} aoMudar={mudarTipo} colunas={3} />

      <Escolha
        rotulo={tipo === "TRANSFERENCIA" ? "Sai da marca" : "Marca"}
        opcoes={opcoesMarca}
        valor={marca}
        aoMudar={setMarca}
        nome="marca_id"
        colunas={3}
      />

      {tipo === "TRANSFERENCIA" ? (
        <Escolha
          rotulo="Entra na marca"
          opcoes={opcoesMarca.filter((o) => o.valor !== marca)}
          valor={destino}
          aoMudar={setDestino}
          nome="marca_destino_id"
          colunas={3}
        />
      ) : null}

      <Campo
        rotulo={`Quantidade (${produto.unidade})`}
        name="quantidade"
        value={quantidade}
        onChange={(e) => setQuantidade(e.target.value)}
        inputMode={fracionado ? "decimal" : "numeric"}
        autoComplete="off"
        placeholder={fracionado ? "ex.: 2,5" : "ex.: 10"}
        autoFocus
        className="num"
      />

      <div>
        <Campo
          rotulo={exigeMotivo(tipo) ? "Motivo (obrigatório)" : "Motivo (opcional)"}
          name="motivo"
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
        />
        <div className="mt-2 flex flex-wrap gap-2">
          {MOTIVOS_RAPIDOS[tipo].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMotivo(m)}
              className="rounded-full border border-borda bg-superficie px-3 py-1 text-xs font-medium hover:bg-superficie-2"
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {tipo !== "TRANSFERENCIA" ? (
        <Campo
          rotulo="Nota fiscal / pedido (opcional)"
          name="documento"
          autoComplete="off"
          value={documento}
          onChange={(e) => setDocumento(e.target.value)}
        />
      ) : null}

      {estado.erro ? <Aviso tipo="erro">{estado.erro}</Aviso> : null}
      {pedirConfirmacao ? <Aviso tipo="erro">{estado.confirmarNegativo}</Aviso> : null}

      <Botao type="submit" className="w-full text-base" disabled={enviando || !marca} variante={pedirConfirmacao ? "perigo" : "primario"}>
        {enviando ? "Lançando…" : pedirConfirmacao ? "Confirmar mesmo com saldo negativo" : "Confirmar"}
      </Botao>
    </form>
  );
}
