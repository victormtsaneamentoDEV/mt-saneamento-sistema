import type { NextRequest } from "next/server";
import { atualizarSessao } from "@/lib/supabase/middleware";

export function middleware(req: NextRequest) {
  return atualizarSessao(req);
}

export const config = {
  // Tudo, menos arquivos estáticos e ícones.
  matcher: ["/((?!_next/static|_next/image|logo.png|icone.png|sw.js|manifest.webmanifest|.*\\.(?:png|jpg|svg|ico)$).*)"],
};
