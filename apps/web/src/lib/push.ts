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

type LinhaPush = { endpoint: string; p256dh: string; auth: string; texto: string; url: string | null; pedido_id: number | null };
type ComRpc = { rpc: (fn: "remover_inscricao_push", args: { ep: string }) => PromiseLike<unknown> };

/** Manda uma lista de avisos para os celulares (remove inscrição que não existe mais). */
async function mandar(sb: ComRpc, linhas: LinhaPush[]): Promise<number> {
  webpush.setVapidDetails("mailto:contato@mtsaneamento.com.br", process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);
  let ok = 0;
  await Promise.all(
    linhas.map(async (p) => {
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
        if (status === 404 || status === 410) await sb.rpc("remover_inscricao_push", { ep: p.endpoint });
        else console.error("Falha ao enviar push", status);
      }
    }),
  );
  return ok;
}

/** Envia para os celulares os avisos recém-criados (chamar depois de ações que geram avisos). Nunca falha a ação. */
export async function enviarPushesPendentes(): Promise<number> {
  if (!pushConfigurado()) return 0;
  try {
    const supabase = await clienteServidor();
    const { data, error } = await supabase.rpc("pegar_pushes_pendentes");
    if (error || !data?.length) return 0;
    return await mandar(supabase as unknown as ComRpc, data);
  } catch (e) {
    console.error("Falha nos pushes", e);
    return 0;
  }
}

/** Pushes dos avisos criados pela rotina diária (cliente com a chave de serviço). */
export async function enviarPushesRobo(sb: ComRpc & { rpc: (fn: "pegar_pushes_robo") => PromiseLike<{ data: LinhaPush[] | null; error: unknown }> }): Promise<number> {
  if (!pushConfigurado()) return 0;
  try {
    const { data, error } = await sb.rpc("pegar_pushes_robo");
    if (error || !data?.length) return 0;
    return await mandar(sb, data);
  } catch (e) {
    console.error("Falha nos pushes da rotina", e);
    return 0;
  }
}
