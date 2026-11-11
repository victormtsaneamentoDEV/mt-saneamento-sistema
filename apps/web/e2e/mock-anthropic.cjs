/* eslint-disable @typescript-eslint/no-require-imports -- script Node (CommonJS) */
/**
 * Simulador da API da Anthropic para o teste do "Montar com IA" (não gasta nada nem precisa de chave).
 * Responde como o modelo faria: busca a curva, calcula um tubo fabricado e entrega o rascunho (propor_itens).
 * Grava cada requisição recebida em MOCK_LOG (JSON por linha) para o teste conferir modelo, ferramentas e pedido.
 *   MOCK_PORTA=4010 MOCK_LOG=/tmp/ia.log node e2e/mock-anthropic.cjs
 */
const http = require("node:http");
const fs = require("node:fs");

const PORTA = Number(process.env.MOCK_PORTA ?? 4010);
const LOG = process.env.MOCK_LOG;
let n = 0;

function resposta(model, content, stop_reason) {
  return { id: `msg_mock_${++n}`, type: "message", role: "assistant", model, content, stop_reason, stop_sequence: null, usage: { input_tokens: 1000, output_tokens: 200 } };
}
const usar = (name, input) => ({ type: "tool_use", id: `toolu_mock_${++n}`, name, input });

http
  .createServer((req, res) => {
    let corpo = "";
    req.on("data", (c) => (corpo += c));
    req.on("end", () => {
      if (!req.url.startsWith("/v1/messages")) {
        res.writeHead(404).end("{}");
        return;
      }
      const b = JSON.parse(corpo);
      if (LOG) fs.appendFileSync(LOG, JSON.stringify({ url: req.url, headers: { beta: req.headers["anthropic-beta"], key: req.headers["x-api-key"] || req.headers.authorization ? "presente" : "ausente", nomes: Object.keys(req.headers) }, body: b }) + "\n");
      const ultima = b.messages[b.messages.length - 1];
      const resultados = Array.isArray(ultima.content) ? ultima.content.filter((c) => c.type === "tool_result") : [];
      const usos = b.messages.flatMap((m) => (m.role === "assistant" && Array.isArray(m.content) ? m.content.filter((c) => c.type === "tool_use") : []));
      const ultimoUso = usos[usos.length - 1];
      let out;
      if (!resultados.length) {
        out = resposta(b.model, [usar("buscar_itens", { termo: "C90JGS 200" })], "tool_use");
      } else if (ultimoUso.name === "buscar_itens") {
        const txt = typeof resultados[0].content === "string" ? resultados[0].content : resultados[0].content.map((c) => c.text).join("");
        const ops = JSON.parse(txt);
        const curva = ops.find((o) => /^CURVA-BOL C90JGS_NG 200$/.test(o.descricao)) ?? ops[0];
        out = resposta(
          b.model,
          [usar("calcular_tubo_fabricado", { dn: 150, extremidades: "FLANGE_PONTA", comprimento_mm: 2300, aba: false, pn: 10, aplicacao: "ÁGUA" })],
          "tool_use",
        );
        out.__curva = curva;
        global.__curva = curva;
      } else if (ultimoUso.name === "calcular_tubo_fabricado") {
        const tubo = JSON.parse(resultados[0].content);
        const c = global.__curva;
        out = resposta(
          b.model,
          [
            usar("propor_itens", {
              itens: [
                { pedido: "3 curvas 90 bolsa DN 200", tipo: "catalogo", chave: c.chave, tubo: null, descricao: c.descricao, quantidade: 3, aplicacao: "ÁGUA", confianca: "alta", observacao: "" },
                { pedido: "2 tubos flange-ponta DN 150 x 2,30 m", tipo: "tubo_fabricado", chave: null, tubo: { dn: 150, extremidades: "FLANGE_PONTA", comprimento_mm: 2300, aba: false, pn: 10 }, descricao: tubo.descricao, quantidade: 2, aplicacao: "ÁGUA", confianca: "alta", observacao: "" },
                { pedido: "1 curva inventada", tipo: "catalogo", chave: "T:PAM:CIF:NAO-EXISTE", tubo: null, descricao: "CURVA INVENTADA", quantidade: 1, aplicacao: "ÁGUA", confianca: "alta", observacao: "" },
                { pedido: "1 motobomba 140 m³/h", tipo: "nao_encontrado", chave: null, tubo: null, descricao: "motobomba 140 m³/h", quantidade: 1, aplicacao: "ÁGUA", confianca: "baixa", observacao: "Não trabalhamos com bombas." },
              ],
            }),
          ],
          "tool_use",
        );
      } else {
        out = resposta(b.model, [{ type: "text", text: "pronto" }], "end_turn");
      }
      delete out.__curva;
      // MOCK_ATRASO_MS: demora de cada resposta (para ver a tela "IA trabalhando" no teste).
      setTimeout(
        () => res.writeHead(200, { "content-type": "application/json", "request-id": `req_mock_${n}` }).end(JSON.stringify(out)),
        Number(process.env.MOCK_ATRASO_MS ?? 0),
      );
    });
  })
  .listen(PORTA, "127.0.0.1", () => console.log(`mock Anthropic em http://127.0.0.1:${PORTA}`));
