import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Sair da lista", robots: { index: false } };
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function sair(form: FormData) {
  "use server";
  const token = String(form.get("token") ?? "");
  if (!UUID.test(token)) redirect("/descadastrar/invalido");
  const supabase = await clienteServidor();
  // O mesmo link serve para a campanha mensal (clientes) e para a apresentação em lote da Prospecção.
  const { data } = await supabase.rpc("descadastrar_campanha", { t: token });
  const { data: prospeccao } = data ? { data: null } : await supabase.rpc("descadastrar_prospeccao", { t: token });
  redirect(`/descadastrar/${data || prospeccao ? "ok" : "invalido"}`);
}

/** Página pública do link "sair da lista" do e-mail (pede confirmação para robôs de e-mail não descadastrarem sozinhos). */
export default async function Descadastrar({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const caixa = "mx-auto mt-16 max-w-md rounded-[10px] border border-borda bg-superficie p-6 text-center";
  if (token === "ok")
    return (
      <main className="px-4">
        <div className={caixa}>
          <h1 className="text-xl font-bold">Pronto, você saiu da lista</h1>
          <p className="mt-2 text-sm text-texto-suave">Não vamos mais enviar o e-mail de apresentação da MT Saneamento para este endereço.</p>
        </div>
      </main>
    );
  if (token === "invalido" || token === "exemplo" || !UUID.test(token))
    return (
      <main className="px-4">
        <div className={caixa}>
          <h1 className="text-xl font-bold">Link inválido</h1>
          <p className="mt-2 text-sm text-texto-suave">Use o link do próprio e-mail ou fale com a MT Saneamento: (65) 3634-3194.</p>
        </div>
      </main>
    );
  return (
    <main className="px-4">
      <form action={sair} className={caixa}>
        <input type="hidden" name="token" value={token} />
        <h1 className="text-xl font-bold">Sair da lista de e-mails</h1>
        <p className="mt-2 text-sm text-texto-suave">Você deixará de receber o e-mail de apresentação da MT Saneamento.</p>
        <button className="mt-5 min-h-11 rounded-lg bg-marca px-5 text-sm font-semibold text-sobre-marca">Confirmar e sair da lista</button>
      </form>
    </main>
  );
}
