import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { enviarPushesRobo } from "@/lib/push";
import type { Database } from "@/lib/supabase/tipos-banco";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Alertas diários dos pedidos (Victor, 14/12/2026; Vercel Schedules, dias úteis de manhã em Cuiabá):
 * pedido parado além do prazo da etapa (Mais → Impostos e custos → Prazos dos pedidos), financeiro sem conferir
 * e entrega chegando sem o pedido estar pronto. Cada alerta sai uma vez só. Protegida pelo CRON_SECRET.
 */
async function rodar(req: Request) {
  const segredo = process.env.CRON_SECRET;
  if (!segredo || req.headers.get("authorization") !== `Bearer ${segredo}`) return new NextResponse("Não autorizado", { status: 401 });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) return NextResponse.json({ erro: "Sem acesso ao banco (SUPABASE_SERVICE_ROLE_KEY)." }, { status: 500 });
  const sb = createClient<Database>(url, chave, { auth: { persistSession: false } });
  const { data: alertas, error } = await sb.rpc("avisar_pedidos_atrasados");
  if (error) return NextResponse.json({ erro: error.message }, { status: 500 });
  const pushes = await enviarPushesRobo(sb as unknown as Parameters<typeof enviarPushesRobo>[0]);
  return NextResponse.json({ ok: true, alertas: alertas ?? 0, pushes });
}

export const GET = rodar;
export const POST = rodar;
