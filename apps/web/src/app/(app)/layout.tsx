import { Navegacao } from "@/components/navegacao";
import { veCusto } from "@/lib/papeis";
import { exigirSessaoAtiva } from "@/lib/sessao";

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const s = await exigirSessaoAtiva();
  return (
    <div className="md:flex">
      <Navegacao veOrcamentos={veCusto(s.papel)} />
      <main className="mx-auto w-full max-w-5xl px-4 pb-24 pt-5 md:px-8 md:pb-10 md:pt-8">{children}</main>
    </div>
  );
}
