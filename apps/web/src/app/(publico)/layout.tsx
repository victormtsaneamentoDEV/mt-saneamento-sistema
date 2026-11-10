export default function LayoutPublico({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col bg-marca px-4 py-10 md:flex-row md:p-0">
      {/* Computador: faixa azul da marca à esquerda, formulário à direita. Celular: logo em cima. */}
      <div className="mx-auto mb-8 flex flex-col items-center md:m-0 md:flex md:w-5/12 md:items-start md:justify-between md:bg-marca-forte md:p-12">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="MT Saneamento" className="h-12 w-auto brightness-0 invert md:h-14" />
        <div className="hidden text-sobre-marca md:block">
          <p className="text-3xl font-bold leading-tight tracking-tight">Estoque, orçamentos e pedidos em um só lugar.</p>
          <p className="mt-3 text-base opacity-80">Distribuidora PAM Saint-Gobain · Cuiabá-MT</p>
        </div>
        <p className="hidden text-sm text-sobre-marca/70 md:block">MT Saneamento</p>
      </div>
      <div className="flex flex-1 items-start justify-center md:items-center md:bg-fundo md:p-12">
        <div className="w-full max-w-sm rounded-2xl bg-superficie p-6 shadow-xl md:shadow-[var(--sombra)]">{children}</div>
      </div>
    </main>
  );
}
