/* eslint-disable @next/next/no-img-element -- fotos pequenas e estáticas de /public/email, iguais às do e-mail */
import type { Metadata } from "next";
import { EMPRESA } from "@/lib/proposta/dados";

export const metadata: Metadata = {
  title: "Catálogo de produtos",
  description: "MT Saneamento: tubos, conexões e válvulas em ferro fundido dúctil, fábrica de tubos flangeados do DN 80 ao DN 700 e estoque em Cuiabá-MT.",
};

const WHATSAPP = "https://wa.me/556536343194";
/** E-mails de vendas do catálogo (Victor, 10/12/2026). */
const EMAILS_VENDAS = ["vendas@mtsaneamento.com.br", "marco@mtsaneamento.com.br", "vendas3@mtsaneamento.com.br"];

/** Linhas de produto (texto do site e do e-mail mensal; fotos em /public/email). */
const LINHAS: Array<{ foto: string; titulo: string; texto: string; itens: string[] }> = [
  {
    foto: "tubos-flangeados",
    titulo: "Tubos flangeados",
    texto: "Fabricação própria, em ferro fundido dúctil, no comprimento do projeto.",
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
    texto: "Flangeadas e de bolsa (JGS).",
    itens: ["Curvas 90°, 45°, 22°30' e 11°15'", "Tês, cruzetas, junções e reduções", "Luvas, extremidades, carretéis, caps e flanges cegos", "PN 10, PN 16 e PN 25"],
  },
  {
    foto: "valvulas",
    titulo: "Válvulas",
    texto: "Para redes de água e esgoto.",
    itens: ["Válvulas gaveta (com volante ou cabeçote)", "Válvulas borboleta", "Válvulas de retenção (portinhola e dupla portinhola)", "Ventosas para água e para esgoto"],
  },
  {
    foto: "luvas-e-juntas",
    titulo: "Luvas e juntas",
    texto: "Para emendas, reparos e desmontagem.",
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
    texto: "Acessórios.",
    itens: ["Hidrômetros", "Flanges avulsos", "Parafusos e porcas", "Anéis de borracha para juntas"],
  },
];

/** Catálogo público (Victor, 10/12/2026): vai no e-mail de apresentação da Prospecção; contatos marco@ e vendas3@, sem botão de PDF. */
export default function Catalogo() {
  return (
    <main className="bg-fundo text-texto">
      <header className="bg-[#1C4FA0] px-4 py-10 text-white">
        <div className="mx-auto max-w-5xl">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="MT Saneamento" className="h-12 w-auto rounded bg-white p-1" />
            <span className="text-sm font-semibold opacity-90">MT Saneamento · Cuiabá-MT</span>
          </div>
          <h1 className="mt-5 text-2xl font-bold md:text-3xl">Catálogo de produtos</h1>
          <p className="mt-1 text-base opacity-90">Tubos, conexões e válvulas em ferro fundido dúctil.</p>
        </div>
      </header>

      <section className="px-4 py-10">
        <div className="mx-auto grid max-w-5xl gap-6 md:grid-cols-2">
          {LINHAS.map((l) => (
            <article key={l.titulo} className="overflow-hidden rounded-[10px] border border-borda bg-superficie">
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

      <section className="bg-superficie px-4 py-8">
        <div className="mx-auto max-w-5xl">
          <h2 className="text-xl font-bold">Contato comercial</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {EMAILS_VENDAS.map((e) => (
              <a key={e} href={`mailto:${e}`} className="inline-flex min-h-11 items-center rounded-lg border border-borda px-4 text-sm font-semibold text-marca hover:bg-fundo">
                {e}
              </a>
            ))}
            <a href={WHATSAPP} className="inline-flex min-h-11 items-center rounded-lg bg-[#1C4FA0] px-4 text-sm font-semibold text-white">
              WhatsApp {EMPRESA.telefone}
            </a>
          </div>
        </div>
      </section>

      <footer className="px-4 py-8 text-sm text-texto-suave">
        <div className="mx-auto max-w-5xl space-y-1">
          <p className="font-semibold text-texto">MT Saneamento — {EMPRESA.razao} · CNPJ {EMPRESA.cnpj}</p>
          <p>
            {EMPRESA.endereco} · {EMPRESA.bairro} · {EMPRESA.cidade} · CEP {EMPRESA.cep}
          </p>
          <p>
            {EMPRESA.telefone} · {EMAILS_VENDAS.join(" · ")} · www.mtsaneamento.com.br
          </p>
        </div>
      </footer>
    </main>
  );
}
