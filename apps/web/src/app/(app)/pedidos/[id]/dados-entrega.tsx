"use client";

import { useState, useTransition } from "react";
import { Aviso, Botao, Campo, Cartao } from "@/components/ui";
import { salvarDadosPedido } from "../acoes";

export function DadosEntrega(p: { pedidoId: number; podeEditar: boolean; prazo: string; nf: string; transportadora: string; rastreio: string; destino: string }) {
  const [v, setV] = useState({ prazo: p.prazo, nf: p.nf, transportadora: p.transportadora, rastreio: p.rastreio, destino: p.destino });
  const [msg, setMsg] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [ocupado, iniciar] = useTransition();
  const mudou = v.prazo !== p.prazo || v.nf !== p.nf || v.transportadora !== p.transportadora || v.rastreio !== p.rastreio || v.destino !== p.destino;
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value });
  return (
    <Cartao className="p-4">
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          iniciar(async () => {
            const r = await salvarDadosPedido({ pedidoId: p.pedidoId, ...v });
            setMsg(r.erro ? { tipo: "erro", texto: r.erro } : { tipo: "ok", texto: "Salvo." });
          });
        }}
        className="grid gap-3 sm:grid-cols-2"
      >
        <fieldset disabled={!p.podeEditar} className="contents">
          <div className="sm:col-span-2">
            <Campo rotulo="Destino (para onde vão os itens)" name="destino" value={v.destino} onChange={set("destino")} placeholder="Ex.: Obra da Carisma — Primavera do Leste/MT" />
          </div>
          <Campo rotulo="Previsão de entrega" type="date" name="prazo" value={v.prazo} onChange={set("prazo")} />
          <Campo rotulo="Nota fiscal" name="nf" value={v.nf} onChange={set("nf")} inputMode="numeric" />
          <Campo rotulo="Transportadora" name="transportadora" value={v.transportadora} onChange={set("transportadora")} />
          <Campo rotulo="Código de rastreio" name="rastreio" value={v.rastreio} onChange={set("rastreio")} />
        </fieldset>
        {p.podeEditar ? (
          <div className="sm:col-span-2">
            <Botao type="submit" variante="secundario" disabled={ocupado || !mudou}>
              {ocupado ? "Salvando…" : "Salvar dados de entrega"}
            </Botao>
          </div>
        ) : null}
        {msg ? (
          <div className="sm:col-span-2">
            <Aviso tipo={msg.tipo}>{msg.texto}</Aviso>
          </div>
        ) : null}
      </form>
    </Cartao>
  );
}
