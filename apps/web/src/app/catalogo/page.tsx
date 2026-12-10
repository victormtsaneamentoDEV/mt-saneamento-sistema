/* eslint-disable @next/next/no-img-element -- fotos pequenas e estáticas de /public/email, iguais às do e-mail */
import type { Metadata } from "next";
import { EMPRESA } from "@/lib/proposta/dados";
import { BotaoImprimir } from "./imprimir";

export const metadata: Metadata = {
  title: "Catálogo de produtos",
  description: "MT Saneamento: tubos, conexões e válvulas em ferro fundido dúctil, fábrica de tubos flangeados do DN 80 ao DN 700 e estoque em Cuiabá-MT.",
};

const WHATSAPP = "https://wa.me/556536343194?text=" + encodeURIComponent("Olá! Vi o catálogo da MT Saneamento e gostaria de um orçamento.");

/** Linhas de produto (texto do site e do e-mail mensal; fotos em /public/email). */
const LINHAS: Array<{ foto: string; titulo: string; texto: string; itens: string[] }> = [
  {
    foto: "tubos-flangeados",
    titulo: "Tubos flangeados — fabricação própria",
    texto: "Fabricados na MT em ferro fundido dúctil, sob medida conforme o projeto da obra.",
    itens: ["DN 80 ao DN 700", "Flange-flange (FF) e flange-ponta (FP), no comprimento pedido", "Flanges PN 10, PN 16 e PN 25", "Água, esgoto, irrigação, mineração e indústria"],
  },
  {
    foto: "tubos-ponta-bolsa",
    titulo: "Tubos ponta e bolsa",
    texto: "Tubos de ferro fundido dúctil com junta elástica (JGS) para adutoras e redes de água e esgoto.",
    itens: ["DN 80 ao DN 700", "Classes K7 e K9", "Barras de 6 metros", "Linha PAM Saint-Gobain"],
  },
  {
    foto: "conexoes",
    titulo: "Conexões flangeadas e de bolsa",
    texto: "Linha completa para montar a rede inteira com o mesmo fornecedor.",
    itens: ["Curvas 90°, 45°, 22°30' e 11°15'", "Tês, cruzetas, junções e reduções", "Luvas, extremidades, carretéis, caps e flanges cegos", "PN 10, PN 16 e PN 25"],
  },
  {
    foto: "valvulas",
    titulo: "Válvulas",
    texto: "Para controle, bloqueio e proteção de redes de água e esgoto.",
    itens: ["Válvulas gaveta (com volante ou cabeçote)", "Válvulas borboleta", "Válvulas de retenção (portinhola e dupla portinhola)", "Ventosas para água e para esgoto"],
  },
  {
    foto: "luvas-e-juntas",
    titulo: "Luvas e juntas",
    texto: "Para emendas, reparos e montagem e desmontagem de válvulas e equipamentos.",
    itens: ["Juntas de desmontagem travadas", "Luvas de correr (junta mecânica)", "Juntas Gibault e juntas travadas (interna e externa)", "Adaptadores universais para PVC, PEAD e ferro"],
  },
  {
    foto: "tampoes",
    titulo: "Tampões e grelhas",
    texto: "Tampões de ferro fundido dúctil para poços de visita de água, esgoto e drenagem.",
    itens: ["Tampões articulados", "Classes de carga para calçada e para via", "Grelhas"],
  },
  {
    foto: "hidrometros",
    titulo: "Hidrômetros e acessórios",
    texto: "Tudo o que completa a obra.",
    itens: ["Hidrômetros", "Flanges avulsos", "Parafusos e porcas", "Anéis de borracha para juntas"],
  },
];

const DESTAQUES: Array<[string, string]> = [
  ["DN 80 a 700", "Fábrica de tubos flangeados sob medida"],
  ["Pronta entrega", "Estoque próprio em Cuiabá-MT"],
  ["PAM Saint-Gobain", "Distribuidor da linha de ferro fundido dúctil"],
  ["Todo o Brasil", "Atendimento a órgãos públicos, concessionárias e construtoras"],
];

/** Catálogo público (Victor, 10/12/2026): vai no e-mail de apresentação da Prospecção; "Salvar em PDF" pela impressão. */
export default function Catalogo() {
  return (
    <main className="bg-fundo text-texto print:bg-white">
      <header className="bg-[#1C4FA0] px-4 py-10 text-white print:py-6">
        <div className="mx-auto max-w-5xl">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="MT Saneamento" className="h-12 w-auto rounded bg-white p-1" />
            <span className="text-sm font-semibold opacity-90">MT Saneamento · Cuiabá-MT</span>
          </div>
          <h1 className="mt-6 max-w-3xl text-3xl leading-tight font-bold md:text-4xl">Tubos, conexões e válvulas em ferro fundido dúctil para água e esgoto</h1>
          <p className="mt-3 max-w-2xl text-base opacity-90">
            Fabricamos tubos flangeados sob medida do DN 80 ao DN 700 e temos amplo estoque à pronta entrega da linha completa para saneamento.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <a href={WHATSAPP} className="inline-flex min-h-11 items-center rounded-lg bg-white px-4 text-sm font-semibold text-[#1C4FA0] print:hidden">
              Pedir orçamento no WhatsApp
            </a>
            <a href={`mailto:${EMPRESA.email}?subject=${encodeURIComponent("Pedido de orçamento")}`} className="inline-flex min-h-11 items-center rounded-lg border border-white/40 px-4 text-sm font-semibold text-white hover:bg-white/10 print:hidden">
              {EMPRESA.email}
            </a>
            <BotaoImprimir />
          </div>
        </div>
      </header>

      <section className="border-b border-borda bg-superficie px-4 py-6">
        <div className="mx-auto grid max-w-5xl gap-4 sm:grid-cols-2 md:grid-cols-4">
          {DESTAQUES.map(([t, d]) => (
            <div key={t}>
              <p className="text-lg font-bold text-marca">{t}</p>
              <p className="text-sm text-texto-suave">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="px-4 py-10">
        <div className="mx-auto grid max-w-5xl gap-6 md:grid-cols-2">
          {LINHAS.map((l) => (
            <article key={l.titulo} className="overflow-hidden rounded-[10px] border border-borda bg-superficie break-inside-avoid">
              <img src={`/email/${l.foto}.jpg`} alt={l.titulo} className="aspect-[16/9] w-full object-cover" loading="lazy" />
              <div className="p-5">
                <h2 className="text-[17px] font-bold">{l.titulo}</h2>
                <p className="mt-1 text-sm text-texto-suave">{l.texto}</p>
                <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
                  {l.itens.map((i) => (
                    <li key={i}>{i}</li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="bg-superficie px-4 py-10 break-inside-avoid">
        <div className="mx-auto max-w-5xl">
          <h2 className="text-2xl font-bold">Como pedir</h2>
          <ol className="mt-4 grid gap-4 md:grid-cols-3">
            {[
              ["Mande a lista ou o projeto", "Planilha do edital, lista de materiais ou o projeto da obra."],
              ["Receba a proposta completa", "Tubos, conexões, válvulas e acessórios numa proposta só, com prazo e frete."],
              ["Entrega na obra", "Do estoque em Cuiabá ou fabricado sob medida, para todo o Brasil."],
            ].map(([t, d], i) => (
              <li key={t} className="rounded-[10px] border border-borda p-4">
                <p className="text-sm font-bold text-marca">{i + 1}.</p>
                <p className="font-semibold">{t}</p>
                <p className="text-sm text-texto-suave">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <footer className="px-4 py-8 text-sm text-texto-suave">
        <div className="mx-auto max-w-5xl space-y-1">
          <p className="font-semibold text-texto">MT Saneamento — {EMPRESA.razao} · CNPJ {EMPRESA.cnpj}</p>
          <p>
            {EMPRESA.endereco} · {EMPRESA.bairro} · {EMPRESA.cidade} · CEP {EMPRESA.cep}
          </p>
          <p>
            {EMPRESA.telefone} (WhatsApp) · {EMPRESA.email} · www.mtsaneamento.com.br
          </p>
        </div>
      </footer>
    </main>
  );
}
