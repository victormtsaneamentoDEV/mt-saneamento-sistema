import type { Metadata } from "next";
import { Titulo } from "@/components/ui";
import { pushConfigurado } from "@/lib/push";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { AtivarNotificacoes } from "./ativar";

export const metadata: Metadata = { title: "Notificações" };
export const dynamic = "force-dynamic";

export default async function Notificacoes() {
  const s = await exigirSessaoAtiva();
  const { data } = await (await clienteServidor()).from("push_inscricoes").select("aparelho, criado_em").order("criado_em", { ascending: false });
  return (
    <>
      <Titulo voltar="/mais">Notificações no celular</Titulo>
      <p className="mb-4 text-sm text-texto-suave">
        Receba os avisos dos pedidos (pedido novo, reserva, envio, cancelamento…) na tela do celular ou do computador, mesmo com o sistema fechado. Ative em cada aparelho que
        você usa.
      </p>
      <AtivarNotificacoes
        chavePublica={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? ""}
        configurado={pushConfigurado()}
        ehAdmin={s.papel === "admin"}
        aparelhos={(data ?? []).map((a) => ({ aparelho: a.aparelho ?? "Aparelho", desde: a.criado_em }))}
      />
    </>
  );
}
