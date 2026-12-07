import type { Metadata } from "next";
import { exigirSessaoAtiva } from "@/lib/sessao";

export const metadata: Metadata = { title: "Painel" };

/** Painéis de TV: tela cheia, sem menu. Exige login (na TV, usar um usuário "Só leitura" do setor). */
export default async function LayoutPainel({ children }: { children: React.ReactNode }) {
  await exigirSessaoAtiva();
  return <div className="min-h-dvh bg-fundo px-6 py-5 text-texto xl:px-10">{children}</div>;
}
