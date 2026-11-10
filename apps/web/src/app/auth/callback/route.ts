import { NextResponse, type NextRequest } from "next/server";
import { clienteServidor } from "@/lib/supabase/servidor";

/** Link de confirmação do e-mail: troca o código por sessão e entra. */
export async function GET(req: NextRequest) {
  const codigo = req.nextUrl.searchParams.get("code");
  const destino = req.nextUrl.clone();
  destino.search = "";
  if (codigo) {
    const supabase = await clienteServidor();
    const { error } = await supabase.auth.exchangeCodeForSession(codigo);
    if (!error) {
      destino.pathname = "/";
      return NextResponse.redirect(destino);
    }
  }
  destino.pathname = "/entrar";
  destino.searchParams.set("erro", "link");
  return NextResponse.redirect(destino);
}
