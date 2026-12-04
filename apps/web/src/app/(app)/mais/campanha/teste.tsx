"use client";

import { useState, useTransition } from "react";
import { Aviso, Botao, Campo } from "@/components/ui";
import { enviarTeste } from "./acoes";

export function EnviarTeste({ vendedores, modelo, padrao }: { vendedores: Array<{ id: string; email: string }>; modelo: string; padrao: string }) {
  const [para, setPara] = useState(padrao);
  const [vendedorId, setVendedorId] = useState(vendedores.find((v) => v.email === padrao)?.id ?? vendedores[0]?.id ?? "");
  const [msg, setMsg] = useState<{ erro?: string; ok?: string } | null>(null);
  const [ocupado, iniciar] = useTransition();
  return (
    <div className="space-y-3">
      <Campo rotulo="Mandar o teste para" name="para" type="email" value={para} onChange={(e) => setPara(e.target.value)} />
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Com o e-mail de qual vendedor</span>
        <select value={vendedorId} onChange={(e) => setVendedorId(e.target.value)} className="min-h-11 w-full rounded-xl border border-borda-forte bg-superficie px-2">
          {vendedores.map((v) => (
            <option key={v.id} value={v.id}>
              {v.email}
            </option>
          ))}
        </select>
      </label>
      <Botao disabled={ocupado || !vendedorId} onClick={() => iniciar(async () => setMsg(await enviarTeste({ para, vendedorId, modelo })))}>
        {ocupado ? "Enviando…" : "Enviar teste deste modelo"}
      </Botao>
      {msg?.erro ? <Aviso tipo="erro">{msg.erro}</Aviso> : msg?.ok ? <Aviso tipo="ok">{msg.ok}</Aviso> : null}
    </div>
  );
}
