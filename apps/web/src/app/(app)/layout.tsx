import { Navegacao } from "@/components/navegacao";
import { exigirSessaoAtiva } from "@/lib/sessao";

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  await exigirSessaoAtiva();
  return (
    <div className="md:flex">
      <Navegacao />
      <main className="mx-auto w-full max-w-5xl px-4 pb-24 pt-5 md:px-8 md:pb-10 md:pt-8">{children}</main>
    </div>
  );
}
