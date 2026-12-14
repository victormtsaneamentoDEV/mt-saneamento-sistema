import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "./tipos-banco";

/** Rotas abertas (sem login). */
const PUBLICAS = ["/entrar", "/cadastro", "/auth/", "/offline", "/privacidade", "/catalogo", "/descadastrar/", "/email/", "/api/descadastrar/", "/api/campanha/diario", "/api/pedidos/alertas"];

export function ehRotaPublica(caminho: string): boolean {
  return PUBLICAS.some((p) => caminho === p || caminho.startsWith(p.endsWith("/") ? p : `${p}/`));
}

/** Renova a sessão do Supabase a cada requisição e manda para /entrar quem não está logado. */
export async function atualizarSessao(req: NextRequest) {
  let resposta = NextResponse.next({ request: req });
  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => req.cookies.getAll(),
        setAll: (lista) => {
          lista.forEach(({ name, value }) => req.cookies.set(name, value));
          resposta = NextResponse.next({ request: req });
          lista.forEach(({ name, value, options }) => resposta.cookies.set(name, value, options));
        },
      },
    },
  );

  // getClaims confere a assinatura do token localmente (chave ES256 publicada pelo projeto, guardada em cache)
  // e renova a sessão quando o token vence; não faz uma ida ao Supabase Auth a cada página.
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims?.sub ? data.claims : null;

  const caminho = req.nextUrl.pathname;
  if (!user && !ehRotaPublica(caminho)) {
    const url = req.nextUrl.clone();
    url.pathname = "/entrar";
    url.search = caminho !== "/" ? `?voltar=${encodeURIComponent(caminho + req.nextUrl.search)}` : "";
    return NextResponse.redirect(url);
  }
  if (user && (caminho === "/entrar" || caminho === "/cadastro")) {
    const url = req.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return resposta;
}
