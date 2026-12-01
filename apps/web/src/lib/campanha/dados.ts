import "server-only";
import type { clienteServidor } from "@/lib/supabase/servidor";
import type { VendedorEmail } from "./email";

type Cliente = Awaited<ReturnType<typeof clienteServidor>>;

/** Endereço público do sistema (links e imagens do e-mail). */
export const BASE_PUBLICA = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "https://mt-saneamento-sistema.vercel.app";

/** Configuração da campanha (fica em configuracoes.campanha_email). */
export interface ConfigCampanha {
  ativa: boolean;
  dia_semana: number;
  hora: number;
  lote: number;
}

/** Serviço de envio de e-mail ainda não ligado no projeto da Vercel (Marketplace → Messaging). */
export function servicoEmailConfigurado(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}

export async function lerConfigCampanha(sb: Cliente): Promise<ConfigCampanha> {
  const { data } = await sb.from("configuracoes").select("valor").eq("chave", "campanha_email").maybeSingle();
  const v = (data?.valor ?? {}) as Partial<ConfigCampanha>;
  return { ativa: v.ativa === true, dia_semana: v.dia_semana ?? 2, hora: v.hora ?? 9, lote: v.lote ?? 50 };
}

/** Nome, e-mail e celular de cada vendedor (os de "Meus dados da proposta"; senão os do cadastro). */
export async function vendedoresCampanha(sb: Cliente, ids: string[]): Promise<Map<string, VendedorEmail>> {
  const m = new Map<string, VendedorEmail>();
  await Promise.all(
    ids.map(async (id) => {
      const { data } = await sb.rpc("dados_vendedor_proposta", { vendedor: id });
      const v = data?.[0];
      if (v) m.set(id, { nome: v.nome ?? "", email: v.email ?? "", celular: v.celular ?? "" });
    }),
  );
  return m;
}
