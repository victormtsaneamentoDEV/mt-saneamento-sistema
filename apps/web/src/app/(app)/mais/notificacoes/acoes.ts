"use server";

import webpush from "web-push";
import { pushConfigurado } from "@/lib/push";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

type Inscricao = { endpoint: string; keys: { p256dh: string; auth: string } };

export async function salvarInscricao(sub: Inscricao, aparelho: string): Promise<{ erro?: string }> {
  await exigirSessaoAtiva();
  if (!/^https:\/\//.test(sub?.endpoint ?? "") || !sub.keys?.p256dh || !sub.keys?.auth) return { erro: "Inscrição inválida." };
  const supabase = await clienteServidor();
  await supabase.from("push_inscricoes").delete().eq("endpoint", sub.endpoint);
  const { error } = await supabase
    .from("push_inscricoes")
    .insert({ endpoint: sub.endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth, aparelho: aparelho.slice(0, 120) });
  return error ? { erro: "Não deu para registrar este aparelho. Tente de novo." } : {};
}

export async function removerInscricao(endpoint: string): Promise<void> {
  await exigirSessaoAtiva();
  const supabase = await clienteServidor();
  await supabase.from("push_inscricoes").delete().eq("endpoint", endpoint);
}

/** Manda uma notificação de teste para os aparelhos da própria pessoa. */
export async function testarNotificacao(): Promise<{ erro?: string; ok?: string }> {
  await exigirSessaoAtiva();
  if (!pushConfigurado()) return { erro: "As notificações ainda não foram configuradas no servidor (falta a chave)." };
  const supabase = await clienteServidor();
  const { data } = await supabase.from("push_inscricoes").select("endpoint, p256dh, auth");
  if (!data?.length) return { erro: "Nenhum aparelho seu está ativado." };
  webpush.setVapidDetails("mailto:contato@mtsaneamento.com.br", process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);
  let ok = 0;
  for (const i of data) {
    try {
      await webpush.sendNotification(
        { endpoint: i.endpoint, keys: { p256dh: i.p256dh, auth: i.auth } },
        JSON.stringify({ titulo: "MT Saneamento", corpo: "Teste: as notificações deste aparelho estão funcionando.", url: "/pedidos/avisos" }),
      );
      ok++;
    } catch (e) {
      const st = (e as { statusCode?: number }).statusCode;
      if (st === 404 || st === 410) await supabase.from("push_inscricoes").delete().eq("endpoint", i.endpoint);
    }
  }
  return ok ? { ok: `Enviado para ${ok} ${ok === 1 ? "aparelho" : "aparelhos"}.` } : { erro: "O teste não chegou. Desative e ative de novo neste aparelho." };
}
