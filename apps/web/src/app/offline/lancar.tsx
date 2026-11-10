"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CloudOff, RefreshCw, Trash2, Wifi } from "lucide-react";
import { useConfirmar } from "@/components/feedback";
import { LeitorCodigo } from "@/components/leitor-codigo";
import { Aviso, Botao, Campo, Cartao, cx } from "@/components/ui";
import {
  avisarMudanca,
  colocarNaFila,
  enviarFila,
  lerCatalogo,
  lerFila,
  normalizarBusca,
  tirarDaFila,
  type Catalogo,
  type LancamentoFila,
  type ProdutoLocal,
} from "@/lib/offline/banco";

const QTD = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 });

function lerNumero(t: string): number | null {
  const s = t.trim().replace(/\./g, "").replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(s)) return null;
  return Number(s);
}

export function LancarSemInternet() {
  const [cat, setCat] = useState<Catalogo | null | undefined>(undefined);
  const [fila, setFila] = useState<LancamentoFila[]>([]);
  const [online, setOnline] = useState(true);
  const [termo, setTermo] = useState("");
  const [produto, setProduto] = useState<ProdutoLocal | null>(null);
  const [tipo, setTipo] = useState<"SAIDA" | "ENTRADA">("SAIDA");
  const [marca, setMarca] = useState<number | null>(null);
  const [quantidade, setQuantidade] = useState("");
  const [motivo, setMotivo] = useState("");
  const [documento, setDocumento] = useState("");
  const [msg, setMsg] = useState<{ tipo: "ok" | "erro" | "info"; texto: string } | null>(null);
  const [enviando, setEnviando] = useState(false);
  const confirmar = useConfirmar();

  const recarregarFila = useCallback(async () => setFila((await lerFila()).sort((a, b) => a.ocorridoEm.localeCompare(b.ocorridoEm))), []);

  useEffect(() => {
    lerCatalogo()
      .then((c) => setCat(c ?? null))
      .catch((e) => {
        console.error("Falha ao ler a lista de produtos do aparelho", e);
        setCat(null);
      });
    recarregarFila();
    setOnline(navigator.onLine);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    window.addEventListener("mt-fila", recarregarFila);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
      window.removeEventListener("mt-fila", recarregarFila);
    };
  }, [recarregarFila]);

  const resultados = useMemo(() => {
    if (!cat || termo.trim().length < 2) return [];
    const palavras = normalizarBusca(termo.trim()).split(/\s+/);
    return cat.produtos.filter((p) => palavras.every((w) => p.busca.includes(w))).slice(0, 30);
  }, [cat, termo]);

  function escolher(p: ProdutoLocal) {
    setProduto(p);
    setTermo("");
    setMsg(null);
    // Marca sugerida: na saída, a que tem mais saldo; na entrada, a primeira (PAM).
    const comSaldo = cat!.marcas.map((m) => ({ ...m, s: p.porMarca[m.nome] ?? 0 })).sort((a, b) => b.s - a.s);
    setMarca(tipo === "SAIDA" && comSaldo[0]?.s ? comSaldo[0].id : (cat!.marcas[0]?.id ?? null));
  }

  async function salvar() {
    setMsg(null);
    if (!produto || !cat) return;
    const q = lerNumero(quantidade);
    if (q === null || q <= 0) return setMsg({ tipo: "erro", texto: "Digite a quantidade (ex.: 10 ou 2,5)." });
    if (produto.unidade === "UN" && !Number.isInteger(q)) return setMsg({ tipo: "erro", texto: "Itens em UN não aceitam quantidade fracionada." });
    if (!marca) return setMsg({ tipo: "erro", texto: "Escolha a marca." });
    if (!motivo.trim()) return setMsg({ tipo: "erro", texto: "Informe o motivo." });
    const m = cat.marcas.find((x) => x.id === marca)!;
    await colocarNaFila({
      chave: crypto.randomUUID(),
      tipo,
      produtoId: produto.id,
      codigo: produto.codigo,
      descricao: produto.descricao,
      unidade: produto.unidade,
      marcaId: m.id,
      marca: m.nome,
      quantidade: q,
      motivo: motivo.trim(),
      documento: documento.trim(),
      ocorridoEm: new Date().toISOString(),
      usuario: cat.usuario,
    });
    avisarMudanca();
    setProduto(null);
    setQuantidade("");
    setDocumento("");
    setMsg({ tipo: "ok", texto: "Guardado no aparelho. Será enviado sozinho quando a internet voltar." });
    if (navigator.onLine) void enviar();
  }

  async function enviar() {
    setEnviando(true);
    try {
      const r = await enviarFila();
      await recarregarFila();
      if (r.enviados) setMsg({ tipo: "ok", texto: `${r.enviados} ${r.enviados === 1 ? "lançamento enviado" : "lançamentos enviados"} para o sistema.` });
      else if (r.pendentes && !r.erros) setMsg({ tipo: "info", texto: "Ainda sem conexão com o sistema (ou é preciso entrar de novo). Tentaremos de novo." });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <div className="mb-4 flex items-center gap-2">
        <h1 className="flex-1 text-xl font-bold tracking-tight">Lançar sem internet</h1>
        <span className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold", online ? "bg-ok-fundo text-ok" : "bg-alerta-fundo text-alerta")}>
          {online ? <Wifi className="size-3.5" aria-hidden /> : <CloudOff className="size-3.5" aria-hidden />}
          {online ? "Com internet" : "Sem internet"}
        </span>
      </div>

      {online ? (
        <Aviso>
          Você está com internet.{" "}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- recarrega a página inteira (esta foi aberta do cache) */}
          <a href="/estoque" className="font-semibold text-marca underline">
            Abrir o sistema
          </a>
        </Aviso>
      ) : null}

      {cat === undefined ? null : cat === null ? (
        <div className="mt-3">
          <Aviso tipo="erro">
            Este aparelho ainda não tem a lista de produtos. Abra o sistema uma vez com internet (com login de quem lança estoque) para ela ser baixada.
          </Aviso>
        </div>
      ) : (
        <Cartao className="mt-3 space-y-4 p-4">
          <p className="text-xs text-texto-suave">
            Lista de produtos de {new Date(cat.baixadoEm).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" })} ({cat.produtos.length} produtos). Saldos podem estar
            desatualizados.
          </p>
          <div role="radiogroup" aria-label="Tipo" className="grid grid-cols-2 gap-2">
            {(["SAIDA", "ENTRADA"] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={tipo === t}
                onClick={() => setTipo(t)}
                className={cx("min-h-11 rounded-xl border text-sm font-semibold", tipo === t ? "border-marca bg-marca text-sobre-marca" : "border-borda bg-superficie")}
              >
                {t === "SAIDA" ? "Saída" : "Entrada"}
              </button>
            ))}
          </div>

          {produto ? (
            <div className="rounded-xl bg-superficie-2 p-3">
              <p className="text-xs text-texto-suave">{produto.codigo}</p>
              <p className="font-semibold leading-snug">{produto.descricao}</p>
              <button type="button" className="mt-1 text-sm font-medium text-marca" onClick={() => setProduto(null)}>
                Trocar produto
              </button>
            </div>
          ) : (
            <div>
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <Campo rotulo="Produto" name="busca-offline" value={termo} onChange={(e) => setTermo(e.target.value)} placeholder="Código ou descrição" autoComplete="off" />
                </div>
                <LeitorCodigo
                  rotulo=""
                  className="w-12 shrink-0 px-0"
                  aoLer={(t) => {
                    const p = cat.produtos.find((x) => x.codigo.toLowerCase() === t.toLowerCase());
                    if (p) escolher(p);
                    else setTermo(t);
                  }}
                />
              </div>
              {resultados.length ? (
                <ul className="mt-2 max-h-72 divide-y divide-borda overflow-auto rounded-xl border border-borda">
                  {resultados.map((p) => (
                    <li key={p.id}>
                      <button type="button" onClick={() => escolher(p)} className="w-full px-3 py-2 text-left hover:bg-superficie-2">
                        <span className="block text-sm font-medium">{p.descricao}</span>
                        <span className="text-xs text-texto-suave">
                          {p.codigo} · {p.unidade}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          )}

          {produto ? (
            <>
              <fieldset>
                <legend className="mb-1 text-sm font-medium">Marca</legend>
                <div className="grid grid-cols-3 gap-2">
                  {cat.marcas.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      aria-pressed={marca === m.id}
                      onClick={() => setMarca(m.id)}
                      className={cx("min-h-11 rounded-xl border px-1 text-xs font-semibold", marca === m.id ? "border-marca bg-marca text-sobre-marca" : "border-borda bg-superficie")}
                    >
                      {m.nome}
                      <span className="block font-normal opacity-80">
                        {QTD.format(produto.porMarca[m.nome] ?? 0)} {produto.unidade}
                      </span>
                    </button>
                  ))}
                </div>
              </fieldset>
              <Campo rotulo={`Quantidade (${produto.unidade})`} name="qtd-offline" inputMode="decimal" value={quantidade} onChange={(e) => setQuantidade(e.target.value)} />
              <Campo rotulo="Motivo" name="motivo-offline" value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder={tipo === "SAIDA" ? "Ex.: venda balcão, pedido 123" : "Ex.: chegou do fornecedor"} />
              <Campo rotulo="Documento (opcional)" name="doc-offline" value={documento} onChange={(e) => setDocumento(e.target.value)} placeholder="NF, pedido…" />
              <Botao type="button" className="w-full" onClick={salvar}>
                Guardar {tipo === "SAIDA" ? "saída" : "entrada"}
              </Botao>
            </>
          ) : null}
          {msg ? <Aviso tipo={msg.tipo === "info" ? "info" : msg.tipo}>{msg.texto}</Aviso> : null}
        </Cartao>
      )}

      <div className="mb-2 mt-6 flex items-center justify-between">
        <h2 className="font-semibold">Aguardando envio ({fila.length})</h2>
        {fila.length ? (
          <button type="button" onClick={enviar} disabled={enviando} className="inline-flex items-center gap-1 text-sm font-medium text-marca disabled:opacity-50">
            <RefreshCw className={cx("size-4", enviando && "animate-spin")} aria-hidden /> Enviar agora
          </button>
        ) : null}
      </div>
      <Cartao className="divide-y divide-borda">
        {fila.length ? (
          fila.map((l) => (
            <div key={l.chave} className="flex items-start gap-2 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">
                  {l.tipo === "SAIDA" ? "Saída" : "Entrada"} · {QTD.format(l.quantidade)} {l.unidade} · {l.marca}
                </p>
                <p className="truncate text-xs text-texto-suave">
                  {l.codigo} — {l.descricao}
                </p>
                <p className="text-xs text-texto-suave">
                  {new Date(l.ocorridoEm).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" })} · {l.motivo}
                </p>
                {l.erro ? <p className="mt-1 text-xs font-semibold text-perigo">Recusado: {l.erro}</p> : null}
              </div>
              <button
                type="button"
                aria-label="Apagar este lançamento da fila"
                className="p-1 text-perigo"
                onClick={async () => {
                  if (await confirmar({ titulo: "Apagar este lançamento?", texto: "Ele sai da fila e não será enviado ao sistema.", botao: "Apagar", perigo: true })) {
                    await tirarDaFila(l.chave);
                    avisarMudanca();
                  }
                }}
              >
                <Trash2 className="size-4" aria-hidden />
              </button>
            </div>
          ))
        ) : (
          <p className="px-4 py-6 text-center text-sm text-texto-suave">Nada aguardando envio.</p>
        )}
      </Cartao>
    </>
  );
}
