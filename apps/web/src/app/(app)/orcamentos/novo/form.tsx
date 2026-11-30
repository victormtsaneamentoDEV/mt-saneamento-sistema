"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { Search } from "lucide-react";
import { ConsultarReceita } from "@/components/consultar-receita";
import { Aviso, Botao, Campo, Cartao } from "@/components/ui";
import { buscarClientes, criarOrcamento, type ClienteBusca } from "../acoes";

const fmtDoc = (d: string | null) =>
  !d ? "" : d.length === 14 ? d.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5") : d.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4");

/** Etiquetas de imposto do cliente (30/11/2026): contribuinte pela IE e dentro/fora de MT; o orçamento herda isso. */
function ImpostosCliente({ c }: { c: ClienteBusca }) {
  const uf = (c.uf ?? "").toUpperCase();
  const fora = uf !== "" && uf !== "MT";
  const contrib = c.contribuinte_icms;
  const chip = "rounded-full px-2 py-0.5 text-[11px] font-semibold";
  return (
    <span className="mt-1 flex flex-wrap gap-1.5">
      <span className={`${chip} ${contrib ? "bg-ok-fundo text-ok" : "bg-superficie-2 text-texto-suave"}`}>
        {contrib === null ? "Contribuinte: automático" : contrib ? "Contribuinte (tem IE)" : "Não contribuinte"}
      </span>
      <span className={`${chip} ${fora ? "bg-obra-fundo text-obra-texto" : "bg-marca-suave text-epoxi"}`}>
        {uf === "" ? "UF não informada (ICMS de MT)" : fora ? `Fora de MT (${uf})` : "Dentro de MT"}
      </span>
      {fora && contrib === false ? <span className={`${chip} bg-alerta-fundo text-alerta`}>DIFAL no preço</span> : null}
    </span>
  );
}

export function FormNovoOrcamento() {
  const [estado, acao, enviando] = useActionState(criarOrcamento, {});
  const [termo, setTermo] = useState("");
  const [lista, setLista] = useState<ClienteBusca[]>([]);
  const [buscando, iniciar] = useTransition();
  const [escolhido, setEscolhido] = useState<ClienteBusca | null>(null);
  const [novo, setNovo] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      if (termo.trim().length < 2) return setLista([]);
      iniciar(async () => setLista(await buscarClientes(termo)));
    }, 250);
    return () => clearTimeout(t);
  }, [termo]);

  return (
    <form action={acao} className="space-y-4">
      {!novo ? (
        <>
          <p className="text-sm text-texto-suave">Para qual cliente? Busque pelo nome, CNPJ ou cidade.</p>
          {escolhido ? (
            <Cartao className="flex items-center gap-3 p-4">
              <input type="hidden" name="cliente_id" value={escolhido.id} />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{escolhido.razao_social}</p>
                <p className="text-sm text-texto-suave">
                  {[fmtDoc(escolhido.documento), [escolhido.cidade, escolhido.uf].filter(Boolean).join("/")].filter(Boolean).join(" · ")}
                </p>
                <ImpostosCliente c={escolhido} />
              </div>
              <button type="button" onClick={() => setEscolhido(null)} className="text-sm font-medium text-marca">
                Trocar
              </button>
            </Cartao>
          ) : (
            <div>
              <label className="relative block">
                <span className="sr-only">Buscar cliente</span>
                <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-texto-suave" aria-hidden />
                <input
                  type="search"
                  autoFocus
                  value={termo}
                  onChange={(e) => setTermo(e.target.value)}
                  placeholder="Nome, CNPJ ou cidade do cliente"
                  className={`min-h-12 w-full rounded-xl border border-borda bg-superficie pl-10 pr-3 text-base outline-none focus:border-marca ${buscando ? "opacity-70" : ""}`}
                />
              </label>
              {lista.length ? (
                <ul className="mt-2 divide-y divide-borda overflow-hidden rounded-xl border border-borda bg-superficie">
                  {lista.map((c) => (
                    <li key={c.id}>
                      <button type="button" onClick={() => setEscolhido(c)} className="w-full px-3 py-2.5 text-left hover:bg-superficie-2">
                        <span className="block truncate text-sm font-medium">{c.razao_social}</span>
                        <span className="block text-xs text-texto-suave">
                          {[fmtDoc(c.documento), [c.cidade, c.uf].filter(Boolean).join("/"), c.contato].filter(Boolean).join(" · ")}
                        </span>
                        <ImpostosCliente c={c} />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : termo.trim().length >= 2 && !buscando ? (
                <p className="mt-2 text-sm text-texto-suave">Nenhum cliente encontrado.</p>
              ) : null}
            </div>
          )}
          <Botao type="submit" className="w-full" disabled={enviando}>
            {enviando ? "Criando…" : escolhido ? "Começar orçamento" : "Começar sem cliente (preencho depois)"}
          </Botao>
          <button type="button" onClick={() => setNovo(true)} className="w-full py-2 text-sm font-medium text-marca">
            + Cadastrar cliente novo
          </button>
        </>
      ) : (
        <>
          <Campo rotulo="Razão social" name="razao_social" required autoFocus />
          <div>
            <Campo rotulo="CNPJ ou CPF (opcional)" name="documento" inputMode="numeric" />
            <ConsultarReceita campo="documento" />
          </div>
          <div className="grid grid-cols-[1fr_5rem] gap-3">
            <Campo rotulo="Cidade" name="cidade" />
            <Campo rotulo="UF" name="uf" maxLength={2} placeholder="MT" />
          </div>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Contribuinte de ICMS?</span>
            <select name="contribuinte_icms" defaultValue="" className="min-h-11 w-full rounded-xl border border-borda bg-superficie px-2">
              <option value="">Automático pela IE</option>
              <option value="sim">Sim (tem IE)</option>
              <option value="nao">Não (sem IE, CPF ou órgão público)</option>
            </select>
          </label>
          <p className="text-xs text-texto-suave">Contato, telefone, endereço e IE você completa dentro do orçamento. Eles vão direto para o cadastro do cliente.</p>
          <Botao type="submit" className="w-full" disabled={enviando}>
            {enviando ? "Criando…" : "Cadastrar e começar orçamento"}
          </Botao>
          <button type="button" onClick={() => setNovo(false)} className="w-full py-2 text-sm font-medium text-marca">
            Voltar para a busca
          </button>
        </>
      )}
      {estado.erro ? <Aviso tipo="erro">{estado.erro}</Aviso> : null}
    </form>
  );
}
