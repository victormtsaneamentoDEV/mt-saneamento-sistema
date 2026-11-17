import "server-only";
import webpush from "web-push";
import { clienteServidor } from "./supabase/servidor";

/**
 * Avisos no celular (Web Push). As chaves VAPID ficam nas variáveis de ambiente da Vercel:
 *   NEXT_PUBLIC_VAPID_PUBLIC_KEY  (pública, vai para o navegador)
 *   VAPID_PRIVATE_KEY             (secreta, só no servidor)
 * Sem as chaves, o resto do sistema funciona normalmente (só não manda push).
 */
export function pushConfigurado(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}

/** Envia para os celulares os avisos recém-criados (chamar depois de ações que geram avisos). Nunca falha a ação. */
export async function enviarPushesPendentes(): Promise<number> {
  if (!pushConfigurado()) return 0;
  try {
    const supabase = await clienteServidor();
    const { data, error } = await supabase.rpc("pegar_pushes_pendentes");
    if (error || !data?.length) return 0;
    webpush.setVapidDetails("mailto:contato@mtsaneamento.com.br", process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);
    let ok = 0;
    await Promise.all(
      data.map(async (p) => {
        try {
          await webpush.sendNotification(
            { endpoint: p.endpoint, keys: { p256dh: p.p256dh, auth: p.auth } },
            JSON.stringify({
              titulo: "MT Saneamento",
              corpo: p.texto,
              url: p.url ?? (p.pedido_id ? `/pedidos/${p.pedido_id}` : "/pedidos/avisos"),
              tag: p.pedido_id ? `pedido-${p.pedido_id}` : p.url ? `aviso-${p.url}` : undefined,
            }),
            { TTL: 60 * 60 * 24, urgency: "normal" },
          );
          ok++;
        } catch (e) {
          const status = (e as { statusCode?: number }).statusCode;
          if (status === 404 || status === 410) await supabase.rpc("remover_inscricao_push", { ep: p.endpoint });
          else console.error("Falha ao enviar push", status);
        }
      }),
    );
    return ok;
  } catch (e) {
    console.error("Falha nos pushes", e);
    return 0;
  }
}
