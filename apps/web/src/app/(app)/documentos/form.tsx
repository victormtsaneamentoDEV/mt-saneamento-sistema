"use client";

import { useActionState, useState } from "react";
import { Aviso, Botao, Campo } from "@/components/ui";
import { GRUPOS, TIPOS_DOCUMENTO, ehChaveDocumento } from "@/lib/documentos";
import { salvarDocumento } from "./acoes";

export interface DadosDocumento {
  id?: number;
  tipo?: string;
  nome?: string;
  emissao?: string | null;
  validade?: string | null;
  observacoes?: string | null;
}

const caixa = "min-h-11 w-full rounded-xl border border-borda-forte bg-superficie px-3 text-base";

/** Somar dias a "AAAA-MM-DD". */
function somarDias(iso: string, dias: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

/** Cadastrar documento novo ou renovar (arquivo + validade nova) um que já existe. */
export function FormDocumento({ d = {}, aoTerminar }: { d?: DadosDocumento; aoTerminar?: () => void }) {
  const [estado, acao, salvando] = useActionState(async (a: { erro?: string; ok?: string }, fd: FormData) => {
    const r = await salvarDocumento(a, fd);
    if (r.ok) aoTerminar?.();
    return r;
  }, {});
  const [tipo, setTipo] = useState(d.tipo ?? "");
  const [emissao, setEmissao] = useState(d.emissao ?? "");
  const [validade, setValidade] = useState(d.validade ?? "");
  const t = ehChaveDocumento(tipo) ? TIPOS_DOCUMENTO[tipo] : null;
  const dias = t && "dias" in t ? t.dias : undefined;
  return (
    <form action={acao} className="space-y-3">
      {d.id ? <input type="hidden" name="id" value={d.id} /> : null}
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Tipo</span>
        <select name="tipo" value={tipo} onChange={(e) => setTipo(e.target.value)} required className={caixa}>
          <option value="">Escolha…</option>
          {Object.entries(GRUPOS).map(([g, rotulo]) => (
            <optgroup key={g} label={rotulo}>
              {Object.entries(TIPOS_DOCUMENTO)
                .filter(([, x]) => x.grupo === g)
                .map(([k, x]) => (
                  <option key={k} value={k}>
                    {x.nome}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
        {t && "dica" in t ? <span className="mt-1 block text-sm text-texto-suave">{t.dica}</span> : null}
      </label>
      <Campo rotulo="Nome (como vai aparecer)" name="nome" defaultValue={d.nome ?? ""} placeholder={t?.nome ?? ""} ajuda="Vazio = o nome do tipo. Ex.: Atestado — Águas Cuiabá 2025" />
      <div className="grid grid-cols-2 gap-3">
        <Campo
          rotulo="Emissão"
          name="emissao"
          type="date"
          value={emissao}
          onChange={(e) => {
            setEmissao(e.target.value);
            if (!validade && dias && e.target.value) setValidade(somarDias(e.target.value, dias));
          }}
        />
        <Campo
          rotulo="Validade"
          name="validade"
          type="date"
          value={validade}
          onChange={(e) => setValidade(e.target.value)}
          ajuda={dias ? `Costuma valer ${dias} dias — confira a data impressa.` : "Vazio = não vence."}
        />
      </div>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">{d.id ? "Arquivo novo (deixe vazio para manter o atual)" : "Arquivo (PDF, JPG ou PNG, até 4 MB)"}</span>
        <input type="file" name="arquivo" accept="application/pdf,image/jpeg,image/png" required={!d.id} className="block w-full text-sm" />
      </label>
      <Campo rotulo="Observações" name="observacoes" defaultValue={d.observacoes ?? ""} />
      <Botao type="submit" className="w-full" disabled={salvando}>
        {salvando ? "Enviando…" : d.id ? "Salvar" : "Cadastrar documento"}
      </Botao>
      {estado.erro ? <Aviso tipo="erro">{estado.erro}</Aviso> : null}
      {estado.ok ? <Aviso tipo="ok">{estado.ok}</Aviso> : null}
    </form>
  );
}

/** Abre/fecha o formulário de renovar dentro da linha do documento. */
export function Renovar({ d }: { d: DadosDocumento }) {
  const [aberto, setAberto] = useState(false);
  return aberto ? (
    <div className="mt-3 rounded-lg border border-borda p-3">
      <FormDocumento d={d} aoTerminar={() => setAberto(false)} />
      <button type="button" onClick={() => setAberto(false)} className="mt-2 text-sm text-texto-suave">
        Cancelar
      </button>
    </div>
  ) : (
    <button type="button" onClick={() => setAberto(true)} className="text-sm font-semibold text-marca">
      Renovar / editar
    </button>
  );
}
