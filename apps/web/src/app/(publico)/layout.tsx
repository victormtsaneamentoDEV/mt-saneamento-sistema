import { BotaoTema } from "@/components/botao-tema";

const FRASE = "Estoque, orçamentos e pedidos em um só lugar.";

export default function LayoutPublico({ children }: { children: React.ReactNode }) {
  return (
    <main className="fundo-marca-animado flex min-h-dvh flex-col px-4 py-10 md:flex-row md:p-0">
      {/* Tema claro/escuro também na tela de entrar (canto de cima). */}
      <BotaoTema className="fixed right-3 top-3 z-10 text-white hover:bg-white/15 hover:text-white md:text-texto-suave md:hover:bg-superficie-2 md:hover:text-texto" />
      {/* Computador: faixa da marca à esquerda, formulário à direita. Celular: logo grande em cima. */}
      <div className="mx-auto mb-8 flex flex-col items-center md:m-0 md:flex md:w-5/12 md:items-start md:justify-between md:p-12">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="MT Saneamento: tubos, válvulas e conexões" className="logo-entra h-14 w-auto brightness-0 invert md:h-20" />
        <div className="hidden text-white md:block">
          <p className="text-3xl font-bold leading-tight tracking-tight" aria-label={FRASE}>
            {FRASE.split(" ").map((p, i) => (
              <span key={i} aria-hidden className="revela" style={{ animationDelay: `${0.35 + i * 0.08}s` }}>
                {p}&nbsp;
              </span>
            ))}
          </p>
          <p className="revela mt-3 text-base opacity-80" style={{ animationDelay: "1.1s" }}>
            Distribuidora PAM Saint-Gobain · Cuiabá-MT
          </p>
        </div>
        <p className="hidden text-sm text-white/70 md:block">MT Saneamento</p>
      </div>
      <div className="flex flex-1 items-start justify-center md:items-center md:bg-fundo md:p-12">
        <div className="logo-entra w-full max-w-sm rounded-2xl bg-superficie p-6 shadow-xl md:shadow-[var(--sombra)]" style={{ animationDelay: "0.15s" }}>
          {children}
        </div>
      </div>
    </main>
  );
}
