/**
 * E-mail mensal de apresentação da MT (Victor, 01/12/2026). Texto tirado do site www.mtsaneamento.com.br.
 * HTML em tabelas e estilos na linha (é o que Gmail, Outlook e celular mostram igual). Imagens JPG hospedadas no
 * próprio sistema (/email/*.jpg e /logo.png).
 * Cada mês sai um MODELO diferente (Victor: "a cada mês que repetir os clientes, trocar a arte do e-mail"): os modelos
 * se revezam pelo mês do envio (`modeloDoMes`). O nome do vendedor não aparece; vai o e-mail dele (orçamento e
 * resposta) e o WhatsApp da empresa.
 */

export interface VendedorEmail {
  nome: string;
  email: string;
  celular: string;
}

export interface DadosEmailApresentacao {
  razaoSocial: string;
  vendedor: VendedorEmail;
  linkDescadastro: string;
  /** Endereço público do sistema, sem barra no fim (ex.: https://mt-saneamento-sistema.vercel.app). */
  base: string;
  /** Qual arte usar (padrão: a do mês atual). */
  modelo?: ModeloId;
}

/** WhatsApp da empresa, igual ao do site (Victor, 01/12/2026: "deixar o WhatsApp padronizado em todos"). */
export const WHATSAPP_EMPRESA = "(65) 3634-3194";

const AZUL = "#1C4FA0";
const GRAFITE = "#262B32";
const AMARELO = "#F2B705";
const VERDE = "#1F7A4D";

export type ModeloId = "apresentacao" | "tubos-flangeados" | "pronta-entrega";

interface Modelo {
  id: ModeloId;
  nome: string;
  assunto: string;
  preTexto: string;
  faixa: string;
  titulo: string;
  corFaixa: string;
  /** Foto grande logo abaixo da faixa (opcional). */
  foto?: string;
  paragrafos: string[];
  destaque: { titulo: string; itens: string[] };
  produtos: Array<[string, string]>;
  rodapeProdutos: string;
  fechamento: string;
}

const MODELOS: Modelo[] = [
  {
    id: "apresentacao",
    nome: "Apresentação da MT",
    assunto: "MT Saneamento: tubos, conexões e válvulas em ferro fundido dúctil",
    preTexto: "Estoque à pronta entrega e fabricação de tubos flangeados sob medida, do DN 80 ao DN 700.",
    faixa: "Tubos · Válvulas · Conexões",
    titulo: "Soluções em ferro fundido dúctil para saneamento, água e esgoto",
    corFaixa: AZUL,
    paragrafos: [
      "A <strong>MT Saneamento</strong> fabrica e distribui materiais em ferro fundido dúctil para saneamento, água e esgoto, com qualidade, agilidade e confiabilidade.",
      "Contamos com <strong>amplo estoque à pronta entrega</strong> de tubos, conexões, válvulas, acessórios flangeados e demais componentes para infraestrutura hidráulica, além da <strong>fabricação de tubos flangeados sob medida</strong> conforme as especificações do seu projeto.",
    ],
    destaque: {
      titulo: "Fábrica de tubos flangeados",
      itens: ["Fabricação do DN 80 ao DN 700", "Produção conforme projeto", "Agilidade na entrega", "Alta durabilidade e confiabilidade", "Soluções para água e esgoto"],
    },
    produtos: [
      ["tubos-flangeados", "Tubos flangeados"],
      ["tubos-ponta-bolsa", "Tubos ponta/bolsa"],
      ["conexoes", "Conexões"],
      ["valvulas", "Válvulas"],
      ["luvas-e-juntas", "Luvas e juntas"],
      ["tampoes", "Tampões e grelhas"],
    ],
    rodapeProdutos: "Também trabalhamos com hidrômetros, flanges, parafusos galvanizados e acessórios.",
    fechamento:
      "<strong>Atendimento em todo o Brasil</strong> para saneamento básico, irrigação, mineração, infraestrutura, construção civil e indústrias, com agilidade logística e estoque estratégico em Cuiabá-MT.",
  },
  {
    id: "tubos-flangeados",
    nome: "Fábrica de tubos flangeados",
    assunto: "Tubos flangeados sob medida, do DN 80 ao DN 700 | MT Saneamento",
    preTexto: "Fabricação própria em ferro fundido dúctil, conforme o projeto da sua obra.",
    faixa: "Fábrica de tubos flangeados",
    titulo: "Seu tubo flangeado fabricado sob medida, com precisão técnica",
    corFaixa: GRAFITE,
    foto: "hero-tubos-flangeados",
    paragrafos: [
      "A <strong>MT Saneamento</strong> atua na fabricação de tubos flangeados em ferro fundido dúctil, fornecendo soluções robustas e confiáveis para obras de saneamento em todo o Brasil.",
      "Com estrutura especializada, estoque estratégico e fabricação sob medida, atendemos projetos de água e esgoto com agilidade, qualidade e precisão técnica, desde demandas padronizadas até projetos especiais com especificações diferenciadas.",
    ],
    destaque: {
      titulo: "Por que fabricar com a MT",
      itens: ["Do DN 80 ao DN 700", "Flange-flange e flange-ponta, conforme projeto", "Agilidade na entrega", "Alta durabilidade e confiabilidade", "Água, esgoto, irrigação, mineração e indústria"],
    },
    produtos: [
      ["tubos-flangeados", "Tubos flangeados"],
      ["conexoes", "Conexões flangeadas"],
      ["tubos-ponta-bolsa", "Tubos ponta/bolsa"],
      ["luvas-e-juntas", "Luvas e juntas"],
    ],
    rodapeProdutos: "Mande o projeto ou a lista de materiais: a gente monta a proposta completa, com tubos, conexões e válvulas.",
    fechamento: "<strong>Atendimento em todo o Brasil</strong>, com agilidade logística e estoque estratégico em Cuiabá-MT.",
  },
  {
    id: "pronta-entrega",
    nome: "Estoque à pronta entrega",
    assunto: "Pronta entrega em Cuiabá: válvulas, conexões e tampões | MT Saneamento",
    preTexto: "Amplo estoque de materiais em ferro fundido dúctil para a sua obra não parar.",
    faixa: "Estoque à pronta entrega",
    titulo: "Precisa para ontem? Temos em estoque em Cuiabá-MT",
    corFaixa: VERDE,
    foto: "hero-conexoes",
    paragrafos: [
      "Distribuímos materiais hidráulicos para obras de saneamento, sistemas de abastecimento de água e redes de esgoto, oferecendo <strong>soluções completas em ferro fundido dúctil</strong> com qualidade, agilidade e confiabilidade.",
      "Nosso <strong>estoque à pronta entrega</strong> tem tubos, conexões, válvulas, tampões, hidrômetros e acessórios flangeados para a sua obra não parar.",
    ],
    destaque: {
      titulo: "Nossos valores",
      itens: ["Ética e qualidade", "Agilidade no atendimento e na entrega", "Acessibilidade", "Meio ambiente", "Inovação"],
    },
    produtos: [
      ["valvulas", "Válvulas"],
      ["conexoes", "Conexões"],
      ["tampoes", "Tampões e grelhas"],
      ["hidrometros", "Hidrômetros"],
      ["luvas-e-juntas", "Luvas e juntas"],
      ["tubos-ponta-bolsa", "Tubos ponta/bolsa"],
    ],
    rodapeProdutos: "Não achou o que precisa? Fale com a gente: se não tiver no estoque, a gente busca.",
    fechamento:
      "<strong>Missão:</strong> projetar, desenvolver e comercializar soluções para o saneamento, garantindo sustentabilidade e condições adequadas para uma população sadia.",
  },
];

export const LISTA_MODELOS = MODELOS.map((m) => ({ id: m.id, nome: m.nome, assunto: m.assunto }));

/** Arte do mês: os modelos se revezam (dez/2026 → 1º, jan/2027 → 2º, fev/2027 → 3º, mar/2027 → 1º…). */
export function modeloDoMes(data = new Date()): ModeloId {
  const [a, m] = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Cuiaba", year: "numeric", month: "2-digit" })
    .format(data)
    .split("-")
    .map(Number);
  const indice = (a! * 12 + (m! - 1) - (2026 * 12 + 11)) % MODELOS.length;
  return MODELOS[(indice + MODELOS.length) % MODELOS.length]!.id;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** "VICTOR ARAUJO" → "Victor Araujo" (nomes em maiúsculas no cadastro). */
export function nomeBonito(nome: string): string {
  const n = nome.trim();
  if (n !== n.toUpperCase()) return n;
  return n.toLowerCase().replace(/(^|\s)(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase()).replace(/\s(Da|De|Do|Das|Dos|E)\s/g, (m) => m.toLowerCase());
}

/** (65) 3634-3194 → link do WhatsApp com mensagem pronta. */
export function linkWhatsApp(telefone: string, razaoSocial: string): string | null {
  let d = telefone.replace(/\D/g, "");
  if (d.length === 10 || d.length === 11) d = `55${d}`;
  if (d.length < 12) return null;
  const msg = `Olá! Recebi o e-mail da MT Saneamento${razaoSocial ? ` (${razaoSocial})` : ""} e gostaria de um orçamento.`;
  return `https://wa.me/${d}?text=${encodeURIComponent(msg)}`;
}

/** Cartão pequeno do catálogo (Victor, 10/12/2026: "coloca o catálogo no e-mail… só uma pequena arte"). */
export function cartaoCatalogo(base: string): string {
  const fonte = "font-family:Arial,Helvetica,sans-serif;";
  const link = `${base}/catalogo`;
  const fotos = [
    ["tubos-ponta-bolsa", "Tubos ponta e bolsa"],
    ["luvas-e-juntas", "Juntas e luvas"],
    ["valvulas", "Válvulas"],
  ]
    .map(
      ([f, r]) => `<td width="33%" valign="top" style="padding:4px;"><a href="${link}" style="text-decoration:none;">
        <img src="${base}/email/${f}.jpg" width="176" alt="${r}" style="display:block;width:100%;max-width:176px;height:auto;border-radius:6px;">
        <div style="${fonte}font-size:12px;font-weight:bold;color:#1F242B;padding:6px 2px 0;">${r}</div></a></td>`,
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;border:1px solid #DCE1E8;border-radius:12px;overflow:hidden;background:#FFFFFF;">
  <tr><td style="background:#1C4FA0;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
      <td valign="middle" style="padding:20px 18px;${fonte}color:#FFFFFF;">
        <div style="font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#F2C230;font-weight:bold;">MT Saneamento</div>
        <div style="font-size:21px;line-height:1.2;font-weight:bold;margin-top:6px;">Catálogo de produtos</div>
        <div style="font-size:13px;line-height:1.5;margin-top:6px;opacity:.9;">Ferro fundido dúctil<br>DN 80 a 700</div>
        <a href="${link}" style="display:inline-block;margin-top:14px;padding:10px 18px;background:#FFFFFF;border-radius:8px;${fonte}font-size:14px;font-weight:bold;color:#1C4FA0;text-decoration:none;">Ver catálogo</a>
      </td>
      <td width="46%" valign="middle" style="background:#E0E1E6;"><a href="${link}"><img src="${base}/email/hero-tubos-flangeados.jpg" width="256" alt="Tubo flangeado MT Saneamento" style="display:block;width:100%;max-width:256px;height:auto;"></a></td>
    </tr></table>
  </td></tr>
  <tr><td style="padding:10px 10px 12px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${fotos}</tr></table></td></tr>
</table>`;
}

export function montarEmailApresentacao(d: DadosEmailApresentacao): { assunto: string; html: string; texto: string; modelo: ModeloId } {
  const mod = MODELOS.find((x) => x.id === (d.modelo ?? modeloDoMes())) ?? MODELOS[0]!;
  const v = d.vendedor;
  const zap = linkWhatsApp(WHATSAPP_EMPRESA, d.razaoSocial);
  const cliente = esc(d.razaoSocial);
  const fonte = "font-family:Arial,Helvetica,sans-serif;";
  const img = (nome: string) => `${d.base}/email/${nome}.jpg`;

  const celulas = mod.produtos.map(
    ([arq, rotulo]) => `<td width="50%" valign="top" style="padding:6px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #DCE1E8;border-radius:8px;">
        <tr><td><img src="${img(arq)}" width="270" alt="${esc(rotulo)}" style="display:block;width:100%;max-width:270px;height:auto;border-radius:8px 8px 0 0;"></td></tr>
        <tr><td style="${fonte}font-size:14px;font-weight:bold;color:${GRAFITE};padding:10px 12px;">${esc(rotulo)}</td></tr>
      </table></td>`,
  );
  const linhas: string[] = [];
  for (let i = 0; i < celulas.length; i += 2) linhas.push(`<tr>${celulas[i]}${celulas[i + 1] ?? '<td width="50%"></td>'}</tr>`);

  const html = `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><title>${esc(mod.assunto)}</title></head>
<body style="margin:0;padding:0;background:#EEF1F5;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(mod.preTexto)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#EEF1F5;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#FFFFFF;border-radius:10px;overflow:hidden;">
  <tr><td style="background:#FFFFFF;padding:20px 28px;border-bottom:4px solid ${AMARELO};">
    <img src="${d.base}/logo.png" width="170" alt="MT Saneamento" style="display:block;height:auto;">
  </td></tr>
  <tr><td style="background:${mod.corFaixa};padding:28px;${fonte}color:#FFFFFF;">
    <div style="font-size:13px;letter-spacing:1px;text-transform:uppercase;color:${AMARELO};font-weight:bold;">${esc(mod.faixa)}</div>
    <div style="font-size:24px;line-height:1.25;font-weight:bold;margin-top:8px;">${esc(mod.titulo)}</div>
  </td></tr>
  ${mod.foto ? `<tr><td><img src="${img(mod.foto)}" width="600" alt="" style="display:block;width:100%;max-width:600px;height:auto;"></td></tr>` : ""}
  <tr><td style="padding:28px 28px 8px;${fonte}font-size:15px;line-height:1.6;color:#1F242B;">
    <p style="margin:0 0 14px;">Olá, <strong>${cliente}</strong>!</p>
    ${mod.paragrafos.map((p, i) => `<p style="margin:0${i < mod.paragrafos.length - 1 ? " 0 14px" : ""};">${p}</p>`).join("\n    ")}
  </td></tr>
  <tr><td style="padding:20px 28px 4px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F5F7FA;border-left:4px solid ${AMARELO};border-radius:6px;">
      <tr><td style="padding:16px 18px;${fonte}font-size:14px;line-height:1.7;color:#1F242B;">
        <div style="font-size:16px;font-weight:bold;color:${GRAFITE};margin-bottom:6px;">${esc(mod.destaque.titulo)}</div>
        ${mod.destaque.itens.map((x) => `• ${esc(x)}`).join("<br>")}
      </td></tr>
    </table>
  </td></tr>
  <tr><td style="padding:22px 22px 6px;${fonte}">
    <div style="font-size:16px;font-weight:bold;color:${GRAFITE};padding:0 6px 8px;">Nossos produtos</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${linhas.join("")}</table>
    <div style="font-size:13px;color:#5D6673;padding:6px 6px 0;">${esc(mod.rodapeProdutos)}</div>
  </td></tr>
  <tr><td style="padding:14px 28px 0;">${cartaoCatalogo(d.base)}</td></tr>
  <tr><td style="padding:18px 28px 6px;${fonte}font-size:14px;line-height:1.6;color:#1F242B;">${mod.fechamento}</td></tr>
  <tr><td style="padding:22px 28px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #DCE1E8;border-radius:10px;">
      <tr><td style="padding:18px 20px;${fonte}">
        <div style="font-size:18px;font-weight:bold;color:${GRAFITE};">Fale com a MT Saneamento</div>
        <div style="font-size:14px;color:#1F242B;margin-top:4px;line-height:1.6;">
          ${v.email ? `E-mail: <a href="mailto:${esc(v.email)}" style="color:${AZUL};">${esc(v.email)}</a><br>` : ""}WhatsApp: ${esc(WHATSAPP_EMPRESA)}
        </div>
        <table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:14px;"><tr>
          ${zap ? `<td style="background:${VERDE};border-radius:8px;"><a href="${esc(zap)}" style="display:inline-block;padding:12px 20px;${fonte}font-size:15px;font-weight:bold;color:#FFFFFF;text-decoration:none;">Falar no WhatsApp</a></td><td width="10"></td>` : ""}
          ${v.email ? `<td style="background:${AZUL};border-radius:8px;"><a href="mailto:${esc(v.email)}?subject=${encodeURIComponent("Orçamento MT Saneamento")}" style="display:inline-block;padding:12px 20px;${fonte}font-size:15px;font-weight:bold;color:#FFFFFF;text-decoration:none;">Pedir orçamento</a></td>` : ""}
        </tr></table>
        <div style="font-size:13px;color:#5D6673;margin-top:12px;">Ou é só responder este e-mail.</div>
      </td></tr>
    </table>
  </td></tr>
  <tr><td style="background:${GRAFITE};padding:22px 28px;${fonte}font-size:12px;line-height:1.7;color:#A9B2BE;">
    <strong style="color:#FFFFFF;">MT Saneamento</strong> · V E Gomes Araújo Ltda · CNPJ 20.775.930/0001-24<br>
    Av. Fernando Corrêa da Costa, 6225 · Parque Ohara · Cuiabá-MT · CEP 78080-300<br>
    (65) 3634-3194 · <a href="https://www.mtsaneamento.com.br" style="color:#FFFFFF;">www.mtsaneamento.com.br</a> · <a href="https://www.instagram.com/mtsaneamento" style="color:#FFFFFF;">@mtsaneamento</a><br><br>
    Você recebe este e-mail por ser cliente da MT Saneamento. Não quer mais receber?
    <a href="${esc(d.linkDescadastro)}" style="color:${AMARELO};">Clique aqui para sair da lista</a>.
  </td></tr>
</table>
</td></tr></table>
</body></html>`;

  const semTags = (s: string) => s.replace(/<[^>]+>/g, "");
  const texto = [
    `Olá, ${d.razaoSocial}!`,
    "",
    ...mod.paragrafos.map(semTags),
    "",
    `${mod.destaque.titulo}: ${mod.destaque.itens.join("; ")}.`,
    `Produtos: ${mod.produtos.map(([, r]) => r).join(", ")}.`,
    semTags(mod.fechamento),
    "",
    "Fale com a MT Saneamento:",
    v.email ? `E-mail: ${v.email}` : "",
    `WhatsApp: ${WHATSAPP_EMPRESA}${zap ? ` (${zap})` : ""}`,
    "",
    "MT Saneamento · V E Gomes Araújo Ltda · CNPJ 20.775.930/0001-24",
    "Av. Fernando Corrêa da Costa, 6225 · Parque Ohara · Cuiabá-MT · (65) 3634-3194 · www.mtsaneamento.com.br",
    "",
    `Não quer mais receber? ${d.linkDescadastro}`,
  ]
    .filter((l, i, a) => l !== "" || a[i - 1] !== "")
    .join("\n");

  return { assunto: mod.assunto, html, texto, modelo: mod.id };
}
