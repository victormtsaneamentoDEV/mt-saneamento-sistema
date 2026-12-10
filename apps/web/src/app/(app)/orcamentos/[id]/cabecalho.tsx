"use client";

import { useActionState, useState } from "react";
import { ConsultarReceita } from "@/components/consultar-receita";
import { Aviso, Botao, Campo, Cartao } from "@/components/ui";
import type { Orcamento } from "@/lib/orcamentos";
import { formatarNumeroProposta } from "@mt-saneamento/regras";
import { salvarCabecalho } from "../acoes";

const PAGAMENTOS = [
  "à vista",
  "boleto 30 dias (sujeito a análise de crédito)",
  "entrada + 30/60 dias",
  "entrada + 30/60/90 dias",
  "30/60/90 dias (sujeito a análise de crédito)",
  "entrada + 3 parcelas",
  "entrada + 6 parcelas",
  "a combinar",
];
const FRETES = ["CIF, posto obra, descarga por conta do cliente", "FOB, para retirada"];

export function Cabecalho({
  orc,
  editavel,
  representantes,
}: {
  orc: Orcamento;
  editavel: boolean;
  representantes: Array<{ id: number; nome: string; celular: string | null; email: string | null; ativo: boolean }>;
}) {
  const [estado, acao, salvando] = useActionState(salvarCabecalho, {});
  const [pagamento, setPagamento] = useState(orc.condicao_pagamento);
  const [frete, setFrete] = useState(orc.frete);
  // Escolhas controladas: depois de salvar, o React reinicia o formulário e um <select> não controlado
  // voltaria ao valor de quando a página abriu (um segundo "Salvar" apagava o "contribuinte").
  const [contribuinte, setContribuinte] = useState(orc.cliente_contribuinte === true ? "sim" : orc.cliente_contribuinte === false ? "nao" : "");
  const [comissao, setComissao] = useState(String(Math.round(Number(orc.comissao) * 100)));
  const pctTexto = (v: number | null) => (v === null ? "" : String(Math.round(Number(v) * 10000) / 100).replace(".", ","));
  const [fretePct, setFretePct] = useState(pctTexto(orc.frete_pct));
  const [despesasPct, setDespesasPct] = useState(pctTexto(orc.despesas_pct));
  const [encargos, setEncargos] = useState(orc.encargos_no_preco);
  // Margem sobre o custo (Victor, 09/12/2026): preço = custo × (1 + margem); vazio = pela conta (lucro de 10%).
  const margemInicial = !orc.margem_por_grupo ? "" : orc.margem_custo === null ? "grupo" : pctTexto(Number(orc.margem_custo) - 1);
  const [margem, setMargem] = useState(margemInicial === "grupo" ? "" : margemInicial);
  const [modalidade, setModalidade] = useState(orc.modalidade_custo);
  const doc = orc.cliente_documento ?? "";
  const c = (nome: keyof Orcamento, rotulo: string, extra: Partial<React.ComponentProps<"input">> = {}) => (
    <Campo rotulo={rotulo} name={nome} defaultValue={(orc[nome] as string | null) ?? ""} disabled={!editavel} {...extra} />
  );
  return (
    <Cartao className="p-4">
      <form action={acao} className="space-y-4">
        <input type="hidden" name="id" value={orc.id} />
        <fieldset className="space-y-3" disabled={!editavel}>
          <legend className="mb-1 text-sm font-semibold text-texto-suave">Cliente</legend>
          {c("cliente_nome", "Razão social")}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Campo rotulo="CNPJ / CPF" name="cliente_documento" defaultValue={doc} inputMode="numeric" disabled={!editavel} />
              {editavel ? <ConsultarReceita campo="cliente_documento" /> : null}
            </div>
            <div>
              {c("cliente_ie", "Inscrição estadual")}
              {editavel ? (
                <div className="mt-1 flex flex-wrap gap-x-3 text-xs">
                  <a className="font-medium text-marca" href={`http://www.sintegra.gov.br/`} target="_blank" rel="noopener">
                    Consultar Sintegra ↗
                  </a>
                </div>
              ) : null}
            </div>
          </div>
          <label className="block rounded-xl border border-borda-forte bg-superficie-2 p-3">
            <span className="mb-1 block text-sm font-semibold">Cliente é contribuinte de ICMS?</span>
            <select
              name="cliente_contribuinte"
              value={contribuinte}
              onChange={(e) => setContribuinte(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-borda bg-superficie px-2"
            >
              <option value="">Automático pela IE</option>
              <option value="sim">Sim, contribuinte (tem IE)</option>
              <option value="nao">Não contribuinte (prefeitura, órgão público, sem IE)</option>
            </select>
            <span className="mt-1 block text-xs text-texto-suave">
              Vem do cadastro do cliente: com IE = contribuinte; sem IE, CPF ou órgão público = não contribuinte. Não sai na proposta. O ICMS
              fica no preço nos dois casos (pela UF de entrega). Entrega fora de MT + não contribuinte: a MT paga o DIFAL e ele entra no preço.
            </span>
          </label>
          <div className="grid grid-cols-2 gap-3">
            {c("contato", "Contato")}
            {c("email", "E-mail", { type: "email", inputMode: "email" })}
            {c("telefone", "Telefone", { inputMode: "tel" })}
            {c("celular", "Celular (WhatsApp)", { inputMode: "tel" })}
          </div>
        </fieldset>

        <fieldset className="space-y-3" disabled={!editavel}>
          <legend className="mb-1 text-sm font-semibold text-texto-suave">Entrega</legend>
          {c("entrega_local", "Local de entrega (sai em “ENTREGA”)", { placeholder: "ex.: CUIABÁ ou endereço da obra" })}
          {c("obra", "Obra (sai em “OBRA”)", { placeholder: "ex.: ETA Petrópolis, ID 352" })}
          {c("entrega_endereco", "Endereço")}
          <div className="grid grid-cols-[1fr_5rem] gap-3">
            {c("entrega_cidade", "Cidade")}
            {c("entrega_uf", "UF", { maxLength: 2 })}
          </div>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Comissão do vendedor</span>
            <select name="comissao" value={comissao} onChange={(e) => setComissao(e.target.value)} className="min-h-11 w-full rounded-xl border border-borda bg-superficie px-2">
              <option value="0">Sem comissão</option>
              <option value="1">1% (cliente que já compra)</option>
              <option value="2">2% (padrão)</option>
              <option value="3">3% (margem boa)</option>
              <option value="4">4%</option>
              <option value="5">5%</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Margem sobre o custo (%)</span>
            <input type="hidden" name="margem_inicial" value={margemInicial} />
            <input
              name="margem_custo"
              inputMode="decimal"
              value={margem}
              onChange={(e) => setMargem(e.target.value)}
              placeholder={margemInicial === "grupo" ? "por grupo (válvulas 60, conexões 55, tubos 50)" : "vazio = pela conta (lucro 10%)"}
              className="min-h-11 w-full rounded-xl border border-borda bg-superficie px-3"
            />
            <span className="mt-1 block text-xs text-texto-suave">
              Preço = custo + essa %. Padrão 60. Mudar recalcula todos os itens (desfaz valores editados à mão).
            </span>
          </label>
          {/* Frete e despesas só deste orçamento (Victor, 25/11/2026): vazio = padrão (10%); 0 = remove. */}
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1 block text-sm font-medium">Frete (% da nota)</span>
              <input
                name="frete_pct"
                inputMode="decimal"
                value={fretePct}
                onChange={(e) => setFretePct(e.target.value)}
                placeholder="padrão 10"
                className="min-h-11 w-full rounded-xl border border-borda bg-superficie px-3"
              />
              <span className="mt-1 block text-xs text-texto-suave">Só vale com frete CIF. 0 = sem frete.</span>
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium">Despesas da empresa (%)</span>
              <input
                name="despesas_pct"
                inputMode="decimal"
                value={despesasPct}
                onChange={(e) => setDespesasPct(e.target.value)}
                placeholder="padrão 10"
                className="min-h-11 w-full rounded-xl border border-borda bg-superficie px-3"
              />
              <span className="mt-1 block text-xs text-texto-suave">Vazio = padrão. 0 = sem despesas.</span>
            </label>
          </div>
          {/* Tirar um imposto só desta proposta (Victor, 27/11/2026); o preço recalcula ao salvar. */}
          <fieldset className="rounded-xl border border-borda px-3 py-2">
            <legend className="px-1 text-sm font-medium">Tirar imposto desta proposta</legend>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
              {([
                ["PIS", "PIS"],
                ["COFINS", "COFINS"],
                ["ICMS", "ICMS"],
                ["IRPJ_CSLL", "IRPJ + CSLL"],
              ] as const).map(([k, r]) => (
                <label key={k} className="flex items-center gap-1.5">
                  <input type="checkbox" name={`tirar_${k}`} defaultChecked={(orc.impostos_removidos ?? []).includes(k)} className="size-4 accent-marca" />
                  {r}
                </label>
              ))}
            </div>
            <span className="mt-1 block text-xs text-texto-suave">Marcado = esse imposto não entra no preço nem no resultado deste orçamento.</span>
          </fieldset>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="encargos_no_preco" checked={encargos} onChange={(e) => setEncargos(e.target.checked)} className="mt-0.5 size-4" />
            <span>
              <span className="font-medium">Somar impostos, frete, despesas e lucro nos preços</span>
              <span className="block text-xs text-texto-suave">
                Preço = custo ÷ (1 − PIS − COFINS − ICMS − IPI − despesas − frete CIF − comissão − lucro). Lucro líquido da configuração (Mais → Impostos e custos; 10% em 2026); multiplicador 1 (mude só para cobrar mais num item). Desconto reduz o lucro.
              </span>
            </span>
          </label>
        </fieldset>

        <fieldset className="space-y-3" disabled={!editavel}>
          <legend className="mb-1 text-sm font-semibold text-texto-suave">Condições (rodapé da proposta)</legend>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1 block text-sm font-medium">Custo PAM</span>
              <select name="modalidade_custo" value={modalidade} onChange={(e) => setModalidade(e.target.value as typeof modalidade)} className="min-h-11 w-full rounded-xl border border-borda bg-superficie px-2">
                <option value="CIF">CIF (entregue em Cuiabá)</option>
                <option value="FOB">FOB</option>
              </select>
            </label>
            {c("validade_dias", "Validade (dias)", { inputMode: "numeric", defaultValue: String(orc.validade_dias) })}
          </div>
          {/* Representante (Victor, 10/12/2026): o PDF sai com nome, celular e e-mail dele no lugar do vendedor. */}
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Vendedor na proposta (sai no PDF)</span>
            <select name="representante_id" defaultValue={orc.representante_id ? String(orc.representante_id) : ""} className="min-h-11 w-full rounded-xl border border-borda bg-superficie px-2">
              <option value="">Quem fez o orçamento</option>
              {representantes
                .filter((r) => r.ativo || r.id === orc.representante_id)
                .map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.nome} (representante)
                  </option>
                ))}
            </select>
          </label>
          {/* Consumo ou revenda (Victor, 09/12/2026): sai no PDF no campo "CONSUMO/REVENDA". */}
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Consumo ou revenda (sai no PDF)</span>
            <select name="finalidade" defaultValue={orc.finalidade === "REVENDA" ? "REVENDA" : "CONSUMO"} className="min-h-11 w-full rounded-xl border border-borda bg-superficie px-2">
              <option value="CONSUMO">Consumo</option>
              <option value="REVENDA">Revenda</option>
            </select>
          </label>
          {c("numero_proposta", "Nº da proposta (sai no PDF)", { placeholder: `vazio = ${formatarNumeroProposta(orc.numero)}` })}
          {c("prazo_entrega", "Prazo de entrega")}
          <div>
            <Campo rotulo="Condição de pagamento" name="condicao_pagamento" value={pagamento} onChange={(e) => setPagamento(e.target.value)} disabled={!editavel} />
            {editavel ? (
              <div className="mt-2 flex flex-wrap gap-2">
                {PAGAMENTOS.map((p) => (
                  <button key={p} type="button" onClick={() => setPagamento(p)} className="rounded-full border border-borda bg-superficie px-2.5 py-1 text-xs">
                    {p}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          <div>
            <Campo rotulo="Frete" name="frete" value={frete} onChange={(e) => setFrete(e.target.value)} disabled={!editavel} />
            {editavel ? (
              <div className="mt-2 flex flex-wrap gap-2">
                {FRETES.map((p) => (
                  <button key={p} type="button" onClick={() => setFrete(p)} className="rounded-full border border-borda bg-superficie px-2.5 py-1 text-xs">
                    {p.split(",")[0]}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          {c("observacoes", "Anotação interna (não sai no PDF)")}
        </fieldset>

        {estado.erro ? <Aviso tipo="erro">{estado.erro}</Aviso> : null}
        {estado.ok ? <Aviso tipo="ok">{estado.ok} O que faltava no cadastro do cliente também foi preenchido.</Aviso> : null}
        {editavel ? (
          <Botao type="submit" className="w-full" disabled={salvando}>
            {salvando ? "Salvando…" : "Salvar cliente e condições"}
          </Botao>
        ) : null}
      </form>
    </Cartao>
  );
}
