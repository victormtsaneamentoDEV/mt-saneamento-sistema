import { NextResponse } from "next/server";
import { clienteServidor } from "@/lib/supabase/servidor";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** "Cancelar inscrição" de um clique do Gmail/Outlook (cabeçalho List-Unsubscribe-Post). */
export async function POST(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!UUID.test(token)) return new NextResponse(null, { status: 400 });
  const supabase = await clienteServidor();
  await supabase.rpc("descadastrar_campanha", { t: token });
  return new NextResponse(null, { status: 200 });
}
