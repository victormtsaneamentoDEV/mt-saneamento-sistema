import type { Metadata } from "next";
import { LancarSemInternet } from "./lancar";

export const metadata: Metadata = { title: "Lançar sem internet" };
// Página estática (sem dados do servidor): fica guardada no aparelho e abre mesmo sem conexão.
export const dynamic = "force-static";

export default function Offline() {
  return (
    <main className="mx-auto w-full max-w-lg px-4 pb-16 pt-5">
      <LancarSemInternet />
    </main>
  );
}
