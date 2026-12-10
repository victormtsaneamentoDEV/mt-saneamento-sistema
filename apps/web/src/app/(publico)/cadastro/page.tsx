import type { Metadata } from "next";
import { FormCadastro } from "./form";

export const metadata: Metadata = { title: "Cadastro" };

export default function Cadastro() {
  return (
    <>
      <h1 className="mb-1 text-xl font-bold">Criar cadastro</h1>
      <p className="mb-5 text-sm text-texto-suave">Só funciona com e-mail convidado pelo administrador. Depois do cadastro, ele libera seu acesso.</p>
      <FormCadastro />
    </>
  );
}
