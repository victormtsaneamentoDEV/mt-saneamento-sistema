import { describe, expect, it } from "vitest";
import { ehPapel, lancaEstoque, veCusto } from "@/lib/papeis";
import { formatarCelular, normalizarCelular, traduzirErroAuth, validarCadastro } from "@/lib/validacao";
import { ehRotaPublica } from "@/lib/supabase/middleware";
import { ativo } from "@/components/navegacao";

describe("papéis (mesma regra do banco)", () => {
  it("custo: admin, gerente, vendas, leitura veem; estoque, logística, financeiro não", () => {
    expect(["admin", "gerente", "vendas", "leitura"].every((p) => veCusto(p as never))).toBe(true);
    expect(["estoque", "logistica", "financeiro"].some((p) => veCusto(p as never))).toBe(false);
    expect(veCusto(null)).toBe(false);
  });
  it("lançar estoque: admin, gerente, estoque", () => {
    expect(lancaEstoque("estoque")).toBe(true);
    expect(lancaEstoque("vendas")).toBe(false);
  });
  it("valida papel vindo de formulário", () => {
    expect(ehPapel("vendas")).toBe(true);
    expect(ehPapel("superadmin")).toBe(false);
  });
});

describe("cadastro", () => {
  it("celular: aceita com máscara, com +55, rejeita fixo e curto", () => {
    expect(normalizarCelular("(65) 99999-0000")).toBe("65999990000");
    expect(normalizarCelular("+55 65 99999 0000")).toBe("65999990000");
    expect(normalizarCelular("(65) 3634-3194")).toBeNull();
    expect(normalizarCelular("9999")).toBeNull();
    expect(formatarCelular("65999990000")).toBe("(65) 99999-0000");
  });
  it("valida e normaliza os campos", () => {
    const r = validarCadastro({ nome: "  Victor   Monteiro ", celular: "65999990000", email: " Victor@MT.com ", senha: "12345678" });
    expect(r).toEqual({ ok: true, dados: { nome: "Victor Monteiro", celular: "(65) 99999-0000", email: "victor@mt.com", senha: "12345678" } });
  });
  it("aponta cada erro", () => {
    const r = validarCadastro({ nome: "V", celular: "123", email: "x", senha: "123" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.erros).sort()).toEqual(["celular", "email", "nome", "senha"]);
  });
  it("traduz erros do Supabase", () => {
    expect(traduzirErroAuth("Invalid login credentials")).toBe("E-mail ou senha incorretos.");
    expect(traduzirErroAuth("Email not confirmed")).toMatch(/Confirme seu e-mail/);
    expect(traduzirErroAuth("User already registered")).toMatch(/já tem cadastro/);
  });
});

describe("rotas e navegação", () => {
  it("rotas públicas", () => {
    expect(ehRotaPublica("/entrar")).toBe(true);
    expect(ehRotaPublica("/cadastro")).toBe(true);
    expect(ehRotaPublica("/auth/callback")).toBe(true);
    expect(ehRotaPublica("/estoque")).toBe(false);
    expect(ehRotaPublica("/entrar-falso")).toBe(false);
  });
  it("item ativo da navegação", () => {
    expect(ativo("/", "/")).toBe(true);
    expect(ativo("/estoque/JDTA-0001", "/estoque")).toBe(true);
    expect(ativo("/estoque", "/")).toBe(false);
    expect(ativo("/estoques", "/estoque")).toBe(false);
  });
});
