import type { Metadata } from "next";
import { FormEntrar } from "./form";

export const metadata: Metadata = { title: "Entrar" };

export default async function Entrar({ searchParams }: { searchParams: Promise<{ voltar?: string; erro?: string }> }) {
  const { voltar, erro } = await searchParams;
  return (
    <>
      <h1 className="mb-1 text-xl font-bold">Entrar</h1>
      <p className="mb-5 text-sm text-texto-suave">Use o e-mail e a senha do seu cadastro.</p>
      <FormEntrar voltar={voltar ?? "/"} erroLink={erro === "link" ? "O link expirou ou já foi usado. Entre com e-mail e senha." : undefined} />
    </>
  );
}
