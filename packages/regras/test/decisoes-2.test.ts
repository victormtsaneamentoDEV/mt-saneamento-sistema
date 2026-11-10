import { describe, expect, it } from "vitest";
import {
  consumoFabricacao,
  dividirParcelas,
  etapaPagoCumprida,
  proximoNumeroDoVendedor,
  somarTotais,
  validarCondicaoPagamento,
} from "../src";

describe("numeração por vendedor", () => {
  const propostas = [
    { vendedorId: "marco", numero: 2205 },
    { vendedorId: "marco", numero: 2206 },
    { vendedorId: "victor", numero: 2 },
  ];
  it("cada vendedor segue a própria sequência", () => {
    expect(proximoNumeroDoVendedor(propostas, "marco")).toBe(2207);
    expect(proximoNumeroDoVendedor(propostas, "victor")).toBe(3);
  });
  it("vendedor novo começa do contador 0 → proposta nº 1", () => {
    expect(proximoNumeroDoVendedor(propostas, "novo")).toBe(1);
  });
  it("Admin pode definir o ponto de partida", () => {
    expect(proximoNumeroDoVendedor([], "marco", 2206)).toBe(2207);
    expect(proximoNumeroDoVendedor(propostas, "victor", 100)).toBe(101);
  });
});

describe("consumo da fabricação (baixa de tubo base e flanges)", () => {
  it("3 tubos TFL de 1.500 mm = 4.500 mm de tubo base e 6 flanges", () => {
    expect(consumoFabricacao({ comprimentoMm: 1500, quantidade: 3, flangesPorTubo: 2 })).toEqual({
      tuboBaseMm: 4500,
      flanges: 6,
    });
  });
  it("TK9JGS (sem flange) só consome tubo", () => {
    expect(consumoFabricacao({ comprimentoMm: 6000, quantidade: 1, flangesPorTubo: 0 }).flanges).toBe(0);
  });
  it("rejeita quantidade fracionada ou zero", () => {
    expect(() => consumoFabricacao({ comprimentoMm: 1000, quantidade: 1.5, flangesPorTubo: 1 })).toThrow();
    expect(() => consumoFabricacao({ comprimentoMm: 0, quantidade: 1, flangesPorTubo: 1 })).toThrow();
  });
});

describe("pagamento: à vista ou entrada + 3 a 12 parcelas", () => {
  it("valida limites", () => {
    expect(validarCondicaoPagamento(1000, { tipo: "A_VISTA" })).toBeNull();
    expect(validarCondicaoPagamento(1000, { tipo: "ENTRADA_PARCELAS", entrada: 300, parcelas: 3 })).toBeNull();
    expect(validarCondicaoPagamento(1000, { tipo: "ENTRADA_PARCELAS", entrada: 300, parcelas: 2 })).not.toBeNull();
    expect(validarCondicaoPagamento(1000, { tipo: "ENTRADA_PARCELAS", entrada: 300, parcelas: 13 })).not.toBeNull();
    expect(validarCondicaoPagamento(1000, { tipo: "ENTRADA_PARCELAS", entrada: 0, parcelas: 3 })).not.toBeNull();
    expect(validarCondicaoPagamento(1000, { tipo: "ENTRADA_PARCELAS", entrada: 1000, parcelas: 3 })).not.toBeNull();
  });
  it("parcelas fecham o total centavo a centavo", () => {
    const p = dividirParcelas(61040, 10000, 3);
    expect(p).toEqual([17013.33, 17013.33, 17013.34]);
    expect(somarTotais([10000, ...p])).toBe(61040);
  });
  it("Pago = entrada recebida; parcelas só anotadas", () => {
    expect(etapaPagoCumprida([{ tipo: "ENTRADA", recebidoEm: null }])).toBe(false);
    expect(etapaPagoCumprida([{ tipo: "PARCELA", recebidoEm: new Date() }])).toBe(false);
    expect(etapaPagoCumprida([{ tipo: "ENTRADA", recebidoEm: new Date() }])).toBe(true);
    expect(etapaPagoCumprida([{ tipo: "A_VISTA", recebidoEm: new Date() }])).toBe(true);
  });
});
