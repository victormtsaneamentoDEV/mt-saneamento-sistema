import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { obterSessao } from "@/lib/sessao";
import { sair } from "../(publico)/acoes";
import { Botao } from "@/components/ui";

export const metadata: Metadata = { title: "Aguardando liberação" };

export default async function Aguardando() {
  const s = await obterSessao();
  if (!s) redirect("/entrar");
  if (s.ativo) redirect("/");
  return (
    <main className="flex min-h-dvh items-center justify-center bg-gradient-to-br from-marca-clara to-marca-forte px-4">
      <div className="w-full max-w-sm rounded-2xl bg-superficie p-6 text-center shadow-xl">
        <h1 className="mb-2 text-xl font-bold">Cadastro recebido ✅</h1>
        <p className="mb-1 text-sm">Olá, {s.nome.split(" ")[0]}!</p>
        <p className="mb-6 text-sm text-texto-suave">
          Seu acesso ainda não foi liberado. Avise o administrador (Victor) para liberar e escolher o seu papel.
        </p>
        <form action={sair}>
          <Botao variante="secundario" className="w-full">
            Sair
          </Botao>
        </form>
      </div>
    </main>
  );
}
