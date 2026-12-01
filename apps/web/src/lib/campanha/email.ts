/**
 * E-mail semanal de apresentação da MT (Victor, 01/12/2026). Texto tirado do site www.mtsaneamento.com.br.
 * HTML em tabelas e estilos na linha (é o que Gmail, Outlook e celular mostram igual). Imagens JPG hospedadas no
 * próprio sistema (/email/*.jpg e /logo.png). Cada e-mail sai com o vendedor do cliente (nome, e-mail, WhatsApp).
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
}

/** WhatsApp da empresa, igual ao do site (Victor, 01/12/2026: "deixar o WhatsApp padronizado em todos"). */
export const WHATSAPP_EMPRESA = "(65) 3634-3194";

export const ASSUNTO_APRESENTACAO = "MT Saneamento: tubos, conexões e válvulas em ferro fundido dúctil";
const PRE_TEXTO = "Estoque à pronta entrega e fabricação de tubos flangeados sob medida, do DN 80 ao DN 700.";

const PRODUTOS: Array<[string, string]> = [
  ["tubos-flangeados", "Tubos flangeados"],
  ["tubos-ponta-bolsa", "Tubos ponta/bolsa"],
  ["conexoes", "Conexões"],
  ["valvulas", "Válvulas"],
  ["luvas-e-juntas", "Luvas e juntas"],
  ["tampoes", "Tampões e grelhas"],
];

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** "VICTOR ARAUJO" → "Victor Araujo" (nomes em maiúsculas no cadastro). */
export function nomeBonito(nome: string): string {
  const n = nome.trim();
  if (n !== n.toUpperCase()) return n;
  return n.toLowerCase().replace(/(^|\s)(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase()).replace(/\s(Da|De|Do|Das|Dos|E)\s/g, (m) => m.toLowerCase());
}

/** (65) 99999-9999 → link do WhatsApp com mensagem pronta. */
export function linkWhatsApp(celular: string, razaoSocial: string): string | null {
  let d = celular.replace(/\D/g, "");
  if (d.length === 10 || d.length === 11) d = `55${d}`;
  if (d.length < 12) return null;
  const msg = `Olá! Recebi o e-mail da MT Saneamento${razaoSocial ? ` (${razaoSocial})` : ""} e gostaria de um orçamento.`;
  return `https://wa.me/${d}?text=${encodeURIComponent(msg)}`;
}

export function montarEmailApresentacao(d: DadosEmailApresentacao): { assunto: string; html: string; texto: string } {
  // O nome do vendedor não aparece (Victor, 01/12/2026); só o e-mail dele (orçamento e resposta) e o WhatsApp da empresa.
  const v = d.vendedor;
  const zap = linkWhatsApp(WHATSAPP_EMPRESA, d.razaoSocial);
  const cliente = esc(d.razaoSocial);
  const AZUL = "#1C4FA0";
  const GRAFITE = "#262B32";
  const AMARELO = "#F2B705";
  const fonte = "font-family:Arial,Helvetica,sans-serif;";
  const img = (nome: string) => `${d.base}/email/${nome}.jpg`;

  const celulasProduto = PRODUTOS.map(
    ([arq, rotulo]) => `<td width="50%" valign="top" style="padding:6px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #DCE1E8;border-radius:8px;">
        <tr><td><img src="${img(arq)}" width="270" alt="${esc(rotulo)}" style="display:block;width:100%;max-width:270px;height:auto;border-radius:8px 8px 0 0;"></td></tr>
        <tr><td style="${fonte}font-size:14px;font-weight:bold;color:${GRAFITE};padding:10px 12px;">${esc(rotulo)}</td></tr>
      </table></td>`,
  );
  const linhasProduto = [0, 2, 4].map((i) => `<tr>${celulasProduto[i]}${celulasProduto[i + 1]}</tr>`).join("");

  const html = `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><title>${esc(ASSUNTO_APRESENTACAO)}</title></head>
<body style="margin:0;padding:0;background:#EEF1F5;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(PRE_TEXTO)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#EEF1F5;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#FFFFFF;border-radius:10px;overflow:hidden;">
  <tr><td style="background:#FFFFFF;padding:20px 28px;border-bottom:4px solid ${AMARELO};">
    <img src="${d.base}/logo.png" width="170" alt="MT Saneamento" style="display:block;height:auto;">
  </td></tr>
  <tr><td style="background:${AZUL};padding:28px;${fonte}color:#FFFFFF;">
    <div style="font-size:13px;letter-spacing:1px;text-transform:uppercase;color:${AMARELO};font-weight:bold;">Tubos · Válvulas · Conexões</div>
    <div style="font-size:24px;line-height:1.25;font-weight:bold;margin-top:8px;">Soluções em ferro fundido dúctil para saneamento, água e esgoto</div>
  </td></tr>
  <tr><td style="padding:28px 28px 8px;${fonte}font-size:15px;line-height:1.6;color:#1F242B;">
    <p style="margin:0 0 14px;">Olá, <strong>${cliente}</strong>!</p>
    <p style="margin:0 0 14px;">A <strong>MT Saneamento</strong> fabrica e distribui materiais em ferro fundido dúctil para saneamento, água e esgoto, com qualidade, agilidade e confiabilidade.</p>
    <p style="margin:0;">Contamos com <strong>amplo estoque à pronta entrega</strong> de tubos, conexões, válvulas, acessórios flangeados e demais componentes para infraestrutura hidráulica, além da <strong>fabricação de tubos flangeados sob medida</strong> conforme as especificações do seu projeto.</p>
  </td></tr>
  <tr><td style="padding:20px 28px 4px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F5F7FA;border-left:4px solid ${AMARELO};border-radius:6px;">
      <tr><td style="padding:16px 18px;${fonte}font-size:14px;line-height:1.7;color:#1F242B;">
        <div style="font-size:16px;font-weight:bold;color:${GRAFITE};margin-bottom:6px;">Fábrica de tubos flangeados</div>
        • Fabricação do DN 80 ao DN 700<br>• Produção conforme projeto<br>• Agilidade na entrega<br>• Alta durabilidade e confiabilidade<br>• Soluções para água e esgoto
      </td></tr>
    </table>
  </td></tr>
  <tr><td style="padding:22px 22px 6px;${fonte}">
    <div style="font-size:16px;font-weight:bold;color:${GRAFITE};padding:0 6px 8px;">Nossos produtos</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${linhasProduto}</table>
    <div style="font-size:13px;color:#5D6673;padding:6px 6px 0;">Também trabalhamos com hidrômetros, flanges, parafusos galvanizados e acessórios.</div>
  </td></tr>
  <tr><td style="padding:18px 28px 6px;${fonte}font-size:14px;line-height:1.6;color:#1F242B;">
    <strong>Atendimento em todo o Brasil</strong> para saneamento básico, irrigação, mineração, infraestrutura, construção civil e indústrias, com agilidade logística e estoque estratégico em Cuiabá-MT.
  </td></tr>
  <tr><td style="padding:22px 28px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #DCE1E8;border-radius:10px;">
      <tr><td style="padding:18px 20px;${fonte}">
        <div style="font-size:18px;font-weight:bold;color:${GRAFITE};">Fale com a MT Saneamento</div>
        <div style="font-size:14px;color:#1F242B;margin-top:4px;line-height:1.6;">
          ${v.email ? `E-mail: <a href="mailto:${esc(v.email)}" style="color:${AZUL};">${esc(v.email)}</a><br>` : ""}WhatsApp: ${esc(WHATSAPP_EMPRESA)}
        </div>
        <table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:14px;"><tr>
          ${zap ? `<td style="background:#1F7A4D;border-radius:8px;"><a href="${esc(zap)}" style="display:inline-block;padding:12px 20px;${fonte}font-size:15px;font-weight:bold;color:#FFFFFF;text-decoration:none;">Falar no WhatsApp</a></td><td width="10"></td>` : ""}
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

  const texto = [
    `Olá, ${d.razaoSocial}!`,
    "",
    "A MT Saneamento fabrica e distribui materiais em ferro fundido dúctil para saneamento, água e esgoto, com qualidade, agilidade e confiabilidade.",
    "Amplo estoque à pronta entrega de tubos, conexões, válvulas e acessórios flangeados, e fabricação de tubos flangeados sob medida (DN 80 ao DN 700).",
    "",
    "Produtos: tubos flangeados, tubos ponta/bolsa, conexões, válvulas, luvas e juntas, tampões e grelhas, hidrômetros.",
    "Atendimento em todo o Brasil.",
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

  return { assunto: ASSUNTO_APRESENTACAO, html, texto };
}
