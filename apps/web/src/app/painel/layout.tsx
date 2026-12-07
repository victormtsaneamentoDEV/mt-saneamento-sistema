import type { Metadata } from "next";
import { exigirSessaoAtiva } from "@/lib/sessao";

export const metadata: Metadata = { title: "Painel" };

/** Painéis de TV: tela cheia, sem menu. Exige login (na TV, usar um usuário "Só leitura" do setor). */
export default async function LayoutPainel({ children }: { children: React.ReactNode }) {
  await exigirSessaoAtiva();
  return <div className="min-h-dvh bg-fundo text-texto">{children}</div>;
}
