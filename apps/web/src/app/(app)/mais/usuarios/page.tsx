import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Cartao, Titulo } from "@/components/ui";
import { ehAdmin } from "@/lib/papeis";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { cancelarConvite } from "./acoes";
import { FormConvite } from "./convidar";
import { LinhaUsuario } from "./linha";

export const metadata: Metadata = { title: "Usuários" };
export const dynamic = "force-dynamic";

export default async function Usuarios() {
  const s = await exigirSessaoAtiva();
  if (!ehAdmin(s.papel)) redirect("/mais");
  const supabase = await clienteServidor();
  const { data } = await supabase
    .from("perfis")
    .select("id, nome, email, celular, papel, ativo, criado_em, proposta_numero_inicial")
    .order("ativo")
    .order("criado_em", { ascending: false });
  const usuarios = data ?? [];
  const { data: convites } = await supabase
    .from("convites")
    .select("email, criado_em")
    .is("usado_em", null)
    .order("criado_em", { ascending: false });
  const aguardando = usuarios.filter((u) => !u.ativo).length;

  return (
    <>
      <Titulo voltar="/mais">Usuários</Titulo>
      <p className="mb-3 text-sm text-texto-suave">
        {aguardando ? `${aguardando} aguardando liberação. ` : ""}Escolha o papel e marque “Acesso liberado”.
      </p>
      <Cartao className="mb-4 divide-y divide-borda">
        <FormConvite />
        {(convites ?? []).map((c) => (
          <form key={c.email} action={cancelarConvite} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
            <input type="hidden" name="email" value={c.email} />
            <span className="min-w-0 truncate">Convite aguardando: <b>{c.email}</b></span>
            <button type="submit" className="text-texto-suave underline">Cancelar</button>
          </form>
        ))}
      </Cartao>
      <p className="mb-2 text-sm text-texto-suave">
        Só entra quem for convidado aqui: o e-mail precisa estar na lista antes de criar o cadastro.
      </p>
      <Cartao className="divide-y divide-borda">
        {usuarios.map((u) => (
          <LinhaUsuario key={`${u.id}-${u.papel}-${u.ativo}-${u.proposta_numero_inicial}`} u={u} euMesmo={u.id === s.usuarioId} />
        ))}
      </Cartao>
    </>
  );
}
