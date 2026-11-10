import Link from "next/link";

export default function NaoEncontrado() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-xl font-bold">Página não encontrada</h1>
      <Link href="/" className="font-semibold text-marca">
        Voltar ao início
      </Link>
    </main>
  );
}
