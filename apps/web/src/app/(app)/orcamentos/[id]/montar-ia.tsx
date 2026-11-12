"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Paperclip, Sparkles } from "lucide-react";
import { useAvisar } from "@/components/feedback";
import { Aviso, Botao, cx } from "@/components/ui";
import { adicionarItem, adicionarTuboFabricado } from "../acoes";
import { lerPedidoComIa, type ItemRascunho } from "../acoes-ia";
import { plural } from "@/lib/plural";

const br = (n: number) => String(n).replace(".", ",");
const COR_CONFIANCA = { alta: "text-ok", media: "text-alerta", baixa: "text-perigo" } as const;

/**
 * "Montar com IA": cola o pedido do cliente (ou anexa PDF/foto), a IA monta um rascunho com os itens das tabelas,
 * do estoque e tubos fabricados; o vendedor confere, ajusta a quantidade e adiciona só o que marcar.
 */
export function MontarComIa({ orcamentoId }: { orcamentoId: number }) {
  const [texto, setTexto] = useState("");
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [itens, setItens] = useState<ItemRascunho[] | null>(null);
  const [marcados, setMarcados] = useState<Set<number>>(new Set());
  const [qtds, setQtds] = useState<Record<number, string>>({});
  const [msg, setMsg] = useState<{ erro?: string; resumo?: string }>({});
  const [lendo, iniciarLeitura] = useTransition();
  const [adicionando, iniciarAdicao] = useTransition();
  const router = useRouter();
  const avisar = useAvisar();

  function ler() {
    const fd = new FormData();
    fd.set("texto", texto);
    if (arquivo) fd.set("arquivo", arquivo);
    setMsg({});
    setItens(null);
    iniciarLeitura(async () => {
      const r = await lerPedidoComIa(orcamentoId, fd);
      if (r.erro) return setMsg({ erro: r.erro });
      const lista = r.itens ?? [];
      setItens(lista);
      setMarcados(new Set(lista.filter((i) => i.valido && i.confianca !== "baixa").map((i) => i.id)));
      setQtds(Object.fromEntries(lista.map((i) => [i.id, br(i.quantidade)])));
      setMsg({ resumo: r.resumo });
    });
  }

  function adicionar() {
    if (!itens) return;
    const escolhidos = itens.filter((i) => marcados.has(i.id) && i.valido);
    iniciarAdicao(async () => {
      const falhas: string[] = [];
      const falhouIds = new Set<number>();
      let ok = 0;
      for (const i of escolhidos) {
        const quantidade = qtds[i.id] ?? br(i.quantidade);
        const r =
          i.tipo === "tubo_fabricado" && i.tubo
            ? await adicionarTuboFabricado({
                orcamentoId,
                dn: i.tubo.dn,
                extremidades: i.tubo.extremidades,
                aba: i.tubo.aba,
                pn: i.tubo.pn,
                comprimentoMm: i.tubo.comprimento_mm,
                aplicacao: i.aplicacao,
                quantidade,
              })
            : await adicionarItem({ orcamentoId, chave: i.chave!, aplicacao: i.aplicacao, quantidade });
        if (r.erro) {
          falhas.push(`${i.descricao}: ${r.erro}`);
          falhouIds.add(i.id);
        } else ok++;
      }
      // Fica na lista só o que não entrou (não marcados, não encontrados e os que deram erro).
      setItens(itens.filter((i) => !escolhidos.includes(i) || falhouIds.has(i.id)));
      setMarcados(new Set());
      setMsg({ erro: falhas.length ? `Não entraram: ${falhas.join(" · ")}` : undefined, resumo: `${plural(ok, "item entrou", "itens entraram")} no orçamento.` });
      if (ok) avisar(`${plural(ok, "item adicionado", "itens adicionados")} pela IA`);
      router.refresh();
    });
  }

  const nMarcados = itens?.filter((i) => marcados.has(i.id) && i.valido).length ?? 0;

  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium">
        Pedido do cliente
        <textarea
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          rows={6}
          placeholder={"Cole aqui a mensagem, e-mail ou lista do cliente. Ex.:\n3 curvas 90 bolsa DN 200\n2 tubos flange-ponta DN 150 x 2,30 m\n10 barras de tubo K9 DN 100"}
          className="mt-1 w-full rounded-xl border border-borda-forte bg-superficie p-3 text-sm outline-none focus:border-marca focus:ring-2 focus:ring-marca/25"
        />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-borda bg-superficie px-3 py-2 text-sm font-medium">
          <Paperclip className="size-4" aria-hidden />
          {arquivo ? arquivo.name : "Anexar PDF ou foto"}
          <input
            type="file"
            accept="application/pdf,image/png,image/jpeg,image/webp"
            className="sr-only"
            aria-label="Anexar PDF ou foto do pedido"
            onChange={(e) => setArquivo(e.target.files?.[0] ?? null)}
          />
        </label>
        {arquivo ? (
          <button type="button" onClick={() => setArquivo(null)} className="text-xs text-texto-suave underline">
            tirar arquivo
          </button>
        ) : null}
        <span className="flex-1" />
        <Botao type="button" onClick={ler} disabled={lendo || adicionando || (!texto.trim() && !arquivo)}>
          <Sparkles className="size-4" aria-hidden />
          {lendo ? "Lendo o pedido… (pode levar 1 a 2 min)" : "Ler pedido com IA"}
        </Botao>
      </div>
      <p className="text-xs text-texto-suave">
        A IA procura cada item nas tabelas, no estoque e calcula tubo fabricado. Ela só sugere: nada entra no orçamento sem você marcar e clicar em adicionar.
      </p>

      {lendo ? <IaTrabalhando texto={texto} arquivo={arquivo?.name ?? null} /> : null}

      {msg.erro ? <Aviso tipo="erro">{msg.erro}</Aviso> : null}
      {msg.resumo ? <Aviso tipo="ok">{msg.resumo}</Aviso> : null}

      {itens?.length ? (
        <div className="space-y-2">
          <ul className="divide-y divide-borda rounded-xl border border-borda">
            {itens.map((i) => (
              <li key={i.id} className={cx("flex items-start gap-3 p-3", !i.valido && "bg-superficie-2")}>
                <input
                  type="checkbox"
                  aria-label={`Adicionar ${i.descricao}`}
                  disabled={!i.valido}
                  checked={marcados.has(i.id)}
                  onChange={(e) => {
                    const s = new Set(marcados);
                    if (e.target.checked) s.add(i.id);
                    else s.delete(i.id);
                    setMarcados(s);
                  }}
                  className="mt-1 size-4"
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium leading-snug">{i.valido ? i.descricao : `Não encontrado: ${i.pedido}`}</span>
                  <span className="block text-xs text-texto-suave">
                    pedido: “{i.pedido}” · {i.aplicacao.toLowerCase()}
                    {i.valido ? (
                      <span className={cx("ml-1 font-semibold", COR_CONFIANCA[i.confianca])}>· confiança {i.confianca}</span>
                    ) : null}
                  </span>
                  {i.observacao ? <span className="block text-xs text-alerta">{i.observacao}</span> : null}
                </span>
                {i.valido ? (
                  <label className="w-24 shrink-0 text-right text-xs">
                    <span className="sr-only">Quantidade de {i.descricao}</span>
                    <input
                      inputMode="decimal"
                      value={qtds[i.id] ?? ""}
                      onChange={(e) => setQtds({ ...qtds, [i.id]: e.target.value })}
                      className="num min-h-9 w-16 rounded-lg border border-borda bg-superficie px-2 text-right"
                    />{" "}
                    {i.unidade}
                  </label>
                ) : null}
              </li>
            ))}
          </ul>
          <Botao type="button" className="w-full" onClick={adicionar} disabled={!nMarcados || adicionando || lendo}>
            {adicionando ? "Adicionando…" : `Adicionar ${plural(nMarcados, "item", "itens")} ao orçamento`}
          </Botao>
        </div>
      ) : null}
    </div>
  );
}

/** Frases do painel "IA trabalhando", tiradas do próprio pedido: uma por linha, na ordem em que a IA vai procurar. */
function frasesDoPedido(texto: string, arquivo: string | null): string[] {
  const linhas = texto
    .split(/\n|;/)
    .map((l) => l.trim().replace(/\s+/g, " "))
    .filter((l) => l.length >= 3)
    .slice(0, 12)
    .map((l) => `Procurando “${l.length > 48 ? `${l.slice(0, 47)}…` : l}”`);
  return [
    arquivo ? `Lendo o arquivo ${arquivo}` : "Lendo o pedido",
    ...linhas,
    ...(linhas.length ? [] : ["Procurando os itens nas tabelas e no estoque"]),
    "Conferindo os itens encontrados",
    "Montando a lista para você revisar",
  ];
}

const TROCA_MS = 3500;

/**
 * Enquanto a IA lê (pode levar 1 a 2 min): borda com feixe de luz girando (estilo "border beam"), frase do que ela
 * está fazendo e o tempo passando, para o vendedor ver que não travou. As frases são uma estimativa pela ordem do
 * pedido (a resposta da IA só chega no fim); a última fica parada até terminar.
 */
function IaTrabalhando({ texto, arquivo }: { texto: string; arquivo: string | null }) {
  const [frases] = useState(() => frasesDoPedido(texto, arquivo));
  const [inicio] = useState(() => Date.now());
  const [agora, setAgora] = useState(inicio);
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 500);
    return () => clearInterval(t);
  }, []);
  const seg = Math.floor((agora - inicio) / 1000);
  const i = Math.min(Math.floor((agora - inicio) / TROCA_MS), frases.length - 1);
  return (
    <div className="borda-viva rounded-xl px-4 py-3" role="status" aria-live="polite">
      <div className="flex items-center gap-3">
        <Sparkles className="size-5 shrink-0 text-marca-clara" aria-hidden />
        <p key={i} className="frase-entra min-w-0 flex-1 truncate text-sm font-medium">
          {frases[i]}…
        </p>
        <span className="num shrink-0 text-xs text-texto-suave">
          {Math.floor(seg / 60)}:{String(seg % 60).padStart(2, "0")}
        </span>
      </div>
      <p className="mt-1 pl-8 text-xs text-texto-suave">Pode levar 1 a 2 minutos. Fique nesta tela até terminar.</p>
    </div>
  );
}
