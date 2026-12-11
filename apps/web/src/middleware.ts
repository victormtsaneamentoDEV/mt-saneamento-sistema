import { NextResponse, type NextRequest } from "next/server";
import { atualizarSessao } from "@/lib/supabase/middleware";

/** Endereço bonito do catálogo (Victor, 11/12/2026): só mostra o catálogo, nada do sistema. */
const HOST_CATALOGO = "catalogo.mtsaneamento.com.br";

export function middleware(req: NextRequest) {
  if (req.headers.get("host")?.split(":")[0] === HOST_CATALOGO) {
    const caminho = req.nextUrl.pathname;
    if (caminho === "/") {
      const url = req.nextUrl.clone();
      url.pathname = "/catalogo";
      return NextResponse.rewrite(url);
    }
    if (caminho !== "/catalogo" && !caminho.startsWith("/email/")) {
      const url = req.nextUrl.clone();
      url.pathname = "/";
      url.search = "";
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }
  return atualizarSessao(req);
}

export const config = {
  // Tudo, menos arquivos estáticos e ícones.
  matcher: ["/((?!_next/static|_next/image|logo.png|icone.png|sw.js|manifest.webmanifest|.*\\.(?:png|jpg|svg|ico)$).*)"],
};
