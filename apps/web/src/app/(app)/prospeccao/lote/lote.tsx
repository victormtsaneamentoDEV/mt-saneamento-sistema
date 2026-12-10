"use client";

import { useActionState, useState } from "react";
import { Check, Mail, Send } from "lucide-react";
import { Aviso, Botao } from "@/components/ui";
import { enviarLoteSistema, registrarLote } from "../acoes";

/** Um grupo de até 40 endereços em Cco: abre o e-mail pronto e registra o envio no histórico de cada um. */
export function GrupoCco({ numero, ids, emails, nomes, assunto, corpo }: { numero: number; ids: number[]; emails: string[]; nomes: string[]; assunto: string; corpo: string }) {
  const [aberto, setAberto] = useState(false);
  const href = `mailto:?bcc=${emails.map(encodeURIComponent).join(",")}&subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(corpo)}`;
  return (
    <div className="rounded-[10px] border border-borda p-3">
      <a
        href={href}
        onClick={() => {
          setAberto(true);
          void registrarLote(ids);
        }}
        className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-marca px-4 text-sm font-semibold text-sobre-marca hover:bg-marca-forte"
      >
        {aberto ? <Check className="size-4" aria-hidden /> : <Mail className="size-4" aria-hidden />}
        {aberto ? `Grupo ${numero} aberto (registrado)` : `Abrir grupo ${numero} no meu e-mail (${emails.length})`}
      </a>
      <details className="mt-2 text-xs text-texto-suave">
        <summary className="cursor-pointer">Quem está neste grupo</summary>
        <p className="mt-1">{nomes.join(" · ")}</p>
      </details>
    </div>
  );
}

/** Envio pelo serviço de e-mail do sistema (um e-mail para cada, com "sair da lista"). */
export function EnviarPeloSistema({ ids }: { ids: number[] }) {
  const [estado, acao, enviando] = useActionState(enviarLoteSistema, {});
  return (
    <form action={acao} className="space-y-2">
      <input type="hidden" name="ids" value={ids.join(",")} />
      <p className="text-sm text-texto-suave">Vai um e-mail para cada um (até 90 por dia, somando a campanha mensal), com o seu e-mail para resposta e o link “sair da lista”.</p>
      <Botao disabled={enviando}>
        <Send className="size-4" aria-hidden /> {enviando ? "Enviando…" : `Enviar para ${Math.min(ids.length, 90)} agora`}
      </Botao>
      {estado.erro ? <Aviso tipo="erro">{estado.erro}</Aviso> : null}
      {estado.ok ? <Aviso tipo="ok">{estado.ok}</Aviso> : null}
    </form>
  );
}
