"use server";

import { revalidatePath } from "next/cache";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

/** Atualiza a lista com os clientes novos (quem já está mantém o vendedor; descadastrados continuam fora). */
export async function atualizarLista(): Promise<{ erro?: string; ok?: string }> {
  const s = await exigirSessaoAtiva();
  if (s.papel !== "admin" && s.papel !== "gerente") return { erro: "Só Admin ou Gerente." };
  const supabase = await clienteServidor();
  const { data, error } = await supabase.rpc("montar_campanha_destinatarios");
  if (error) return { erro: "Não deu para atualizar a lista. Tente de novo." };
  revalidatePath("/mais/campanha");
  const total = (data ?? []).reduce((a, x) => a + Number(x.emails), 0);
  return { ok: `Lista atualizada: ${total} e-mails.` };
}

/** Teste: manda o e-mail (modelo escolhido) para um endereço, com cliente de exemplo. Não mexe na lista. */
export async function enviarTeste(d: { para: string; vendedorId: string; modelo: string }): Promise<{ erro?: string; ok?: string }> {
  const s = await exigirSessaoAtiva();
  if (s.papel !== "admin" && s.papel !== "gerente") return { erro: "Só Admin ou Gerente." };
  const para = d.para.trim().toLowerCase();
  if (!/^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/.test(para)) return { erro: "E-mail inválido." };
  const { BASE_PUBLICA, lerConfigCampanha, servicoEmailConfigurado, vendedoresCampanha } = await import("@/lib/campanha/dados");
  const { LISTA_MODELOS, montarEmailApresentacao } = await import("@/lib/campanha/email");
  const { enviarEmails } = await import("@/lib/campanha/enviar");
  if (!servicoEmailConfigurado()) return { erro: "O serviço de e-mail (Resend) ainda não está ligado ao projeto." };
  const supabase = await clienteServidor();
  const [cfg, vendedores] = await Promise.all([lerConfigCampanha(supabase), vendedoresCampanha(supabase, [d.vendedorId])]);
  const v = vendedores.get(d.vendedorId);
  if (!v) return { erro: "Vendedor não encontrado." };
  const modelo = LISTA_MODELOS.find((m) => m.id === d.modelo)?.id ?? LISTA_MODELOS[0]!.id;
  const linkDescadastro = `${BASE_PUBLICA}/descadastrar/exemplo`;
  const e = montarEmailApresentacao({ razaoSocial: "CONSTRUTORA EXEMPLO LTDA (TESTE)", vendedor: v, base: BASE_PUBLICA, linkDescadastro, modelo });
  const [r] = await enviarEmails(
    [{ para, assunto: `[TESTE] ${e.assunto}`, html: e.html, texto: e.texto, responderPara: v.email || undefined, linkDescadastro }],
    cfg.remetente,
  );
  await supabase.from("campanha_envios").insert({
    tipo: "TESTE",
    email: para,
    vendedor_id: d.vendedorId,
    status: r?.ok ? "ENVIADO" : "ERRO",
    erro: r?.erro ?? null,
    id_servico: r?.id ?? null,
    modelo,
  });
  revalidatePath("/mais/campanha");
  return r?.ok ? { ok: `Teste enviado para ${para}. Confira a caixa de entrada (e o spam).` } : { erro: `Não saiu: ${r?.erro ?? "erro desconhecido"}` };
}
