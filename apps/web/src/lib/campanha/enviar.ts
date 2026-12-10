import "server-only";

/**
 * Envio pelo Resend (instalado pela Vercel Marketplace; a chave vem em RESEND_API_KEY).
 * Lote de até 100 e-mails por chamada (/emails/batch). Cada e-mail leva o cabeçalho "List-Unsubscribe" de um clique,
 * que o Gmail mostra como "Cancelar inscrição".
 */
export interface EmailParaEnviar {
  para: string;
  assunto: string;
  html: string;
  texto: string;
  responderPara?: string;
  /** Página "sair da lista" (no corpo do e-mail). */
  linkDescadastro: string;
  /** Endereço do descadastro de um clique (POST), para o cabeçalho List-Unsubscribe. */
  linkUmClique?: string;
}

export interface ResultadoEnvio {
  para: string;
  ok: boolean;
  id?: string;
  erro?: string;
}

export const REMETENTE_PADRAO = "MT Saneamento <contato@mtsaneamento.com.br>";

export async function enviarEmails(emails: EmailParaEnviar[], remetente = REMETENTE_PADRAO): Promise<ResultadoEnvio[]> {
  const chave = process.env.RESEND_API_KEY;
  if (!chave) return emails.map((e) => ({ para: e.para, ok: false, erro: "Serviço de e-mail não configurado (RESEND_API_KEY)." }));
  const resultados: ResultadoEnvio[] = [];
  for (let i = 0; i < emails.length; i += 100) {
    const lote = emails.slice(i, i + 100);
    try {
      const r = await fetch("https://api.resend.com/emails/batch", {
        method: "POST",
        headers: { Authorization: `Bearer ${chave}`, "Content-Type": "application/json" },
        body: JSON.stringify(
          lote.map((e) => ({
            from: remetente,
            to: [e.para],
            subject: e.assunto,
            html: e.html,
            text: e.texto,
            ...(e.responderPara ? { reply_to: e.responderPara } : {}),
            headers: { "List-Unsubscribe": `<${e.linkUmClique ?? e.linkDescadastro}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
          })),
        ),
      });
      const corpo = (await r.json().catch(() => null)) as { data?: Array<{ id: string }>; message?: string } | null;
      if (!r.ok) {
        const erro = corpo?.message ?? `Resend respondeu ${r.status}`;
        resultados.push(...lote.map((e) => ({ para: e.para, ok: false, erro })));
        continue;
      }
      lote.forEach((e, j) => resultados.push({ para: e.para, ok: true, id: corpo?.data?.[j]?.id }));
    } catch (err) {
      resultados.push(...lote.map((e) => ({ para: e.para, ok: false, erro: err instanceof Error ? err.message : "Falha de rede" })));
    }
  }
  return resultados;
}
