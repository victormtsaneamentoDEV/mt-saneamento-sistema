import { describe, expect, it } from "vitest";
import { dataCuiaba, extrairDn, gerarSql, lit, normalizarUnidade, resumir, totaisPainel, transformarEstoque } from "../src";
import type { PlanilhaEstoque } from "../src";

/** Planilha pequena, inventada, no mesmo formato da do AppSheet. */
function planilha(): PlanilhaEstoque {
  return {
    Marcas: [{ Marca: "PAM" }, { Marca: "ANGOLINI" }, { Marca: "SEM MARCA" }],
    Produtos: [
      { ID_Produto: "JDTA-0001", Codigo_Original: 1, Categoria: "JDTA", Descricao: "JDTA DN 50", Estoque_Minimo: 5, Unidade: "un", Ativo: "Sim", Medida: "DN 50", Valor_Unitario: 406.13 },
      { ID_Produto: "JDTA-0002", Categoria: "JDTA", Descricao: "JDTA DN 80", Estoque_Minimo: 5, Unidade: "UN", Ativo: "SIM", Valor_Unitario: null, Observacoes_Revisao: "conferir DN" },
      { ID_Produto: "abc123", Categoria: "CURVA C45 FF", Descricao: "CURVA C45 FF- DN 80", Unidade: "un", Ativo: "Sim", Valor_Unitario: 100, Contagem_PAM: 7 },
      { ID_Produto: "JDTA-0001", Categoria: "JDTA", Descricao: "duplicado", Unidade: "un" },
      { ID_Produto: "X-1", Categoria: "X", Descricao: "unidade estranha", Unidade: "kit" },
    ],
    Estoque_Inicial_Marca: [
      { ID_Estoque_Inicial: "EIM-1", ID_Produto: "JDTA-0001", Marca: "SEM MARCA", Quantidade: 40 },
      { ID_Estoque_Inicial: "EIM-2", ID_Produto: "JDTA-0002", Marca: "SEM MARCA", Quantidade: 0 },
      { ID_Estoque_Inicial: "EIM-3", ID_Produto: "NAO-EXISTE", Marca: "SEM MARCA", Quantidade: 3 },
    ],
    Movimentacoes: [
      { ID_Movimentacao: "m1", Data: new Date("2026-10-20T10:09:34Z"), ID_Produto: "JDTA-0001", Tipo: "ENTRADA", Quantidade: 10, Marca: "PAM", Responsavel: "x@y" },
      { ID_Movimentacao: "m2", Data: new Date("2026-10-22T08:55:28Z"), ID_Produto: "JDTA-0001", Tipo: "Saída", Quantidade: 12, Marca: "PAM", Motivo: "PEDIDO 262" },
      { ID_Movimentacao: "m3", ID_Produto: "JDTA-0001", Tipo: "Transferência", Quantidade: 1, Marca: "PAM" },
      { ID_Movimentacao: "m4", ID_Produto: "JDTA-0001", Tipo: "ENTRADA", Quantidade: 0, Marca: "PAM" },
      { ID_Movimentacao: "m5", ID_Produto: "JDTA-0001", Tipo: "ENTRADA", Quantidade: 1, Marca: "MARCA X" },
    ],
    Painel: [{ indicador: "unidades_total", valor: 40 }, { indicador: "valor_estoque", valor: 16245.2 }],
  };
}

describe("transformarEstoque", () => {
  const d = transformarEstoque(planilha());

  it("importa produtos válidos e normaliza unidade, ativo, DN e revisão", () => {
    expect(d.produtos.map((p) => p.codigo)).toEqual(["JDTA-0001", "JDTA-0002", "abc123"]);
    const p1 = d.produtos[0]!;
    expect(p1).toMatchObject({ unidade: "UN", ativo: true, dn: 50, codigoOriginal: "1", valorUnitario: 406.13, emRevisao: false });
    expect(d.produtos[1]).toMatchObject({ emRevisao: true, obsRevisao: "conferir DN", valorUnitario: null, ativo: true });
    expect(d.produtos[2]!.estoqueMinimo).toBe(5);
    expect(d.produtos[2]!.minimoDefinido).toBe(false);
  });

  it("rejeita com motivo: ID repetido, unidade desconhecida, produto/tipo/marca inexistentes, quantidade zero", () => {
    const motivos = d.rejeicoes.map((r) => `${r.aba}:${r.id}:${r.motivo}`);
    expect(motivos).toEqual([
      "Produtos:JDTA-0001:ID_Produto repetido",
      'Produtos:X-1:unidade desconhecida: "kit"',
      "Estoque_Inicial_Marca:EIM-3:produto não encontrado: NAO-EXISTE",
      "Movimentacoes:m3:tipo desconhecido: Transferência",
      "Movimentacoes:m4:quantidade inválida: 0",
      "Movimentacoes:m5:marca desconhecida: MARCA X",
    ]);
  });

  it("estoque inicial: linha zero não vira movimento; produto sem Estoque_Inicial_Marca usa a contagem por marca", () => {
    const iniciais = d.movimentos.filter((m) => m.tipo === "INICIAL").map((m) => `${m.origemId}=${m.marca}:${m.quantidade}`);
    expect(iniciais).toEqual(["EIM:EIM-1=SEM MARCA:40", "CONT:abc123:PAM=PAM:7"]);
  });

  it("movimentos guardam data no fuso de Cuiabá, motivo e responsável", () => {
    const m1 = d.movimentos.find((m) => m.origemId === "MOV:m1")!;
    expect(m1).toMatchObject({ tipo: "ENTRADA", ocorridoEm: "2026-10-20T10:09:34-04:00", responsavel: "x@y" });
    expect(d.movimentos.find((m) => m.origemId === "MOV:m2")).toMatchObject({ tipo: "SAIDA", motivo: "PEDIDO 262" });
  });

  it("resumo: inicial (como o painel) e saldo real; marca negativa aparece", () => {
    const r = resumir(d);
    expect(r.inicial).toMatchObject({ unidades: 40, valor: 16245.2, comEstoque: 1 });
    expect(r.atual.unidades).toBe(45); // 40 + 7 (contagem) + 10 − 12
    expect(r.atual.valor).toBe(15432.94 + 700); // 38 × 406,13 + 7 × 100
    const jdta = r.porProduto.find((p) => p.codigo === "JDTA-0001")!;
    expect(jdta.porMarca).toEqual({ "SEM MARCA": 40, PAM: -2 });
    expect(jdta.marcaNegativa).toBe(true);
    expect(r.atual.negativos).toBe(1);
    expect(r.semValor).toBe(1);
    expect(r.emRevisao).toBe(1);
  });
});

describe("utilitários", () => {
  it("unidades", () => {
    expect(normalizarUnidade("un")).toBe("UN");
    expect(normalizarUnidade("PEÇ")).toBe("UN");
    expect(normalizarUnidade("metro")).toBe("M");
    expect(normalizarUnidade("mm")).toBe("MM");
    expect(normalizarUnidade("kit")).toBeNull();
  });
  it("DN pela medida ou pela descrição", () => {
    expect(extrairDn("DN 150", "x")).toBe(150);
    expect(extrairDn(null, "CURVA C45 FF- DN 80")).toBe(80);
    expect(extrairDn(null, "PARAFUSO 16/80")).toBeNull();
  });
  it("data sem fuso do AppSheet vira horário de Cuiabá (−04:00)", () => {
    expect(dataCuiaba(new Date("2026-11-09T13:49:46Z"))).toBe("2026-11-09T13:49:46-04:00");
    expect(dataCuiaba("ontem")).toBeNull();
  });
  it("literal SQL escapa aspas (evita quebrar a carga)", () => {
    expect(lit("JOELHO 87°30' DN 50")).toBe("'JOELHO 87°30'' DN 50'");
    expect(lit(null)).toBe("null");
    expect(lit(1.5)).toBe("1.5");
    expect(() => lit(Number.NaN)).toThrow();
  });
  it("totais do painel", () => {
    expect(totaisPainel([{ indicador: "zerados", valor: 323 }, { indicador: "x" }])).toEqual({ zerados: 323 });
  });
});

describe("gerarSql", () => {
  const sql = gerarSql(transformarEstoque(planilha()), { fonte: "teste.xlsx", vigenteDesde: "2026-11-10T12:00:00Z" });
  it("é idempotente: usa on conflict em produtos, custos e movimentos", () => {
    expect(sql).toMatch(/on conflict \(codigo\) do update/);
    expect(sql.match(/on conflict \(origem_id\) do nothing/g)).toHaveLength(2);
    expect(sql.startsWith("-- Carga")).toBe(true);
    expect(sql.trim().endsWith("commit;")).toBe(true);
  });
  it("custo entra com chave que inclui o valor (mudou o valor → novo registro no histórico)", () => {
    expect(sql).toContain("'APPSHEET-VU:' || v.codigo || ':' || v.custo");
  });
});
