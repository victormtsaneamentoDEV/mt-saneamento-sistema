import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { BASE_PUBLICA } from "@/lib/campanha/dados";
import { montarEmailApresentacao, modeloDoMes } from "@/lib/campanha/email";
import { enviarEmails } from "@/lib/campanha/enviar";
import type { Database } from "@/lib/supabase/tipos-banco";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

/**
 * Rotina diária do e-mail mensal (Vercel Schedules, dias úteis às 9h de Cuiabá). Só envia com a campanha LIGADA.
 * Pega quem não recebe há `dias_entre_envios` (primeiro quem nunca recebeu), mistura os vendedores (cada um recebe
 * uma parte das respostas do dia) e manda no máximo `lote` por dia (contando o que já saiu hoje, se rodar 2×).
 * Protegida pelo CRON_SECRET (a Vercel manda "Authorization: Bearer …").
 */
async function rodar(req: Request) {
  const segredo = process.env.CRON_SECRET;
  if (!segredo || req.headers.get("authorization") !== `Bearer ${segredo}`) return new NextResponse("Não autorizado", { status: 401 });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) return NextResponse.json({ erro: "Sem acesso ao banco (SUPABASE_SERVICE_ROLE_KEY)." }, { status: 500 });
  const sb = createClient<Database>(url, chave, { auth: { persistSession: false } });

  const { data: cfgLinha } = await sb.from("configuracoes").select("valor").eq("chave", "campanha_email").maybeSingle();
  const cfg = (cfgLinha?.valor ?? {}) as { ativa?: boolean; lote?: number; dias_entre_envios?: number; remetente?: string };
  if (cfg.ativa !== true) return NextResponse.json({ ok: true, enviados: 0, motivo: "campanha desligada" });
  const lote = Math.min(Math.max(cfg.lote ?? 45, 1), 95);
  const dias = cfg.dias_entre_envios ?? 28;

  // Quanto já saiu hoje (dia de Cuiabá): não passa do lote nem se a rotina rodar duas vezes.
  const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Cuiaba" }).format(new Date());
  const { count: jaHoje } = await sb
    .from("campanha_envios")
    .select("id", { count: "exact", head: true })
    .eq("tipo", "CAMPANHA")
    .gte("enviado_em", `${hoje}T04:00:00Z`);
  const restante = lote - (jaHoje ?? 0);
  if (restante <= 0) return NextResponse.json({ ok: true, enviados: 0, motivo: "lote do dia já enviado" });

  const corte = new Date(Date.now() - dias * 86_400_000).toISOString();
  const { data: candidatos, error } = await sb
    .from("campanha_destinatarios")
    .select("email, razao_social, vendedor_id, token, ultimo_envio")
    .is("descadastrado_em", null)
    .or(`ultimo_envio.is.null,ultimo_envio.lt.${corte}`)
    .order("ultimo_envio", { ascending: true, nullsFirst: true })
    .order("criado_em", { ascending: true })
    .limit(400);
  if (error) return NextResponse.json({ erro: error.message }, { status: 500 });
  if (!candidatos?.length) return NextResponse.json({ ok: true, enviados: 0, motivo: "todos já receberam neste ciclo" });

  // Mistura os vendedores: 1 de cada por vez.
  const filas = new Map<string, typeof candidatos>();
  for (const c of candidatos) filas.set(c.vendedor_id, [...(filas.get(c.vendedor_id) ?? []), c]);
  const escolhidos: typeof candidatos = [];
  while (escolhidos.length < restante && [...filas.values()].some((f) => f.length)) {
    for (const f of filas.values()) if (f.length && escolhidos.length < restante) escolhidos.push(f.shift()!);
  }

  const { data: perfis } = await sb.from("perfis").select("id, nome, email, celular, proposta_email, proposta_nome, proposta_celular").in("id", [...filas.keys()]);
  const vend = new Map((perfis ?? []).map((p) => [p.id, { nome: p.proposta_nome ?? p.nome, email: p.proposta_email ?? p.email ?? "", celular: p.proposta_celular ?? p.celular ?? "" }]));
  const modelo = modeloDoMes();

  const emails = escolhidos.map((c) => {
    const v = vend.get(c.vendedor_id) ?? { nome: "", email: "", celular: "" };
    const linkDescadastro = `${BASE_PUBLICA}/descadastrar/${c.token}`;
    const e = montarEmailApresentacao({ razaoSocial: c.razao_social, vendedor: v, base: BASE_PUBLICA, linkDescadastro, modelo });
    return { para: c.email, assunto: e.assunto, html: e.html, texto: e.texto, responderPara: v.email || undefined, linkDescadastro, linkUmClique: `${BASE_PUBLICA}/api/descadastrar/${c.token}` };
  });
  const resultados = await enviarEmails(emails, cfg.remetente);

  const agora = new Date().toISOString();
  const okEmails = resultados.filter((r) => r.ok).map((r) => r.para);
  if (okEmails.length) await sb.from("campanha_destinatarios").update({ ultimo_envio: agora }).in("email", okEmails);
  await sb.from("campanha_envios").insert(
    resultados.map((r) => ({
      tipo: "CAMPANHA",
      email: r.para,
      vendedor_id: escolhidos.find((c) => c.email === r.para)?.vendedor_id ?? null,
      status: r.ok ? "ENVIADO" : "ERRO",
      erro: r.erro ?? null,
      id_servico: r.id ?? null,
      modelo,
      enviado_por: null,
    })),
  );
  return NextResponse.json({ ok: true, modelo, enviados: okEmails.length, erros: resultados.length - okEmails.length });
}

export const GET = rodar;
export const POST = rodar;
