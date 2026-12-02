import "server-only";
import { createHash } from "node:crypto";
import { lerAbasXlsx } from "@mt-saneamento/importacao/ler-linhas";
import { lerPlanilhaEstoqueAbas, normalizarTexto, type ColunasEncontradas } from "@mt-saneamento/importacao/planilha-estoque";
import { validarQuantidade, type Unidade } from "@mt-saneamento/regras";
import type { Papel } from "./papeis";
import { clienteServidor } from "./supabase/servidor";

/** Quem importa a planilha do estoque (lança ajuste): Admin, Gerente e Estoque (Leandro). */
export const importaPlanilhaEstoque = (p: Papel) => p === "admin" || p === "gerente" || p === "estoque";
/** Custo e cadastro novo seguem a regra do banco: Admin e Gerente (permissões por setor, 30/11/2026). */
export const gravaCustoECadastro = (p: Papel) => p === "admin" || p === "gerente";

export interface ProdutoNovo {
  codigo: string | null;
  descricao: string;
  unidade: string;
  categoria: string | null;
  dn: number | null;
}

export interface ItemConferencia {
  /** Linhas do Excel que formaram este item (repetidas são somadas); com aba quando a planilha tem várias. */
  linhas: string[];
  produtoId: string | null;
  codigo: string;
  descricao: string;
  unidade: string;
  marcaId: number | null;
  marca: string | null;
  saldoAtual: number | null;
  contado: number | null;
  diferenca: number | null;
  custoAtual: number | null;
  custo: number | null;
  novo: ProdutoNovo | null;
}

export interface Conferencia {
  arquivo: string;
  hash: string;
  aba?: string;
  colunas: ColunasEncontradas;
  itens: ItemConferencia[];
  rejeitadas: Array<{ linha: number; motivo: string; aba?: string }>;
  avisos: string[];
  gravaCusto: boolean;
}

const DN = /\bDN\s*(\d{2,4})\b/;

/** Lê o arquivo, casa cada linha com os produtos e marcas do sistema e calcula o que vai mudar (sem gravar nada). */
export async function conferirPlanilhaEstoque(buffer: Buffer, arquivo: string, papel: Papel): Promise<Conferencia> {
  const lida = lerPlanilhaEstoqueAbas(await lerAbasXlsx(buffer));
  const hash = createHash("sha256").update(buffer).digest("hex");
  const podeCusto = gravaCustoECadastro(papel);
  const supabase = await clienteServidor();

  const [{ data: produtos }, { data: marcas }, { data: saldos }, { data: custos }] = await Promise.all([
    supabase
      .from("produtos")
      .select("id, codigo, codigo_original, codigo_sap, descricao, unidade, ativo, apelidos")
      .is("excluido_em", null)
      .range(0, 9999),
    // Só marcas ativas: "SEM MARCA" foi desativada (Victor, 02/12/2026) e não recebe mais saldo.
    supabase.from("marcas").select("id, nome").eq("ativa", true).order("prioridade"),
    supabase.from("saldos_marca").select("produto_id, marca_id, saldo").range(0, 49999),
    podeCusto
      ? supabase.from("custos_vigentes").select("produto_id, custo_com_ipi").is("marca_id", null).range(0, 9999)
      : Promise.resolve({ data: [] as Array<{ produto_id: string | null; custo_com_ipi: number | null }> }),
  ]);

  type Prod = NonNullable<typeof produtos>[number];
  const porCodigo = new Map<string, Prod>();
  const porDescricao = new Map<string, Prod[]>();
  // "ABA::DESCRIÇÃO" como está na planilha de controle do estoque (gravado no produto em `apelidos`).
  const porApelido = new Map<string, Prod>();
  for (const p of produtos ?? []) {
    for (const c of [p.codigo, p.codigo_original, p.codigo_sap]) if (c) porCodigo.set(normalizarTexto(c), p);
    const d = normalizarTexto(p.descricao);
    porDescricao.set(d, [...(porDescricao.get(d) ?? []), p]);
    for (const a of p.apelidos ?? []) porApelido.set(a, p);
  }
  const marcaPorNome = new Map((marcas ?? []).map((m) => [normalizarTexto(m.nome), m]));
  const semMarca = marcaPorNome.get("SEM MARCA") ?? null;
  const saldo = new Map<string, number>();
  const marcasDoProduto = new Map<string, number[]>();
  for (const s of saldos ?? []) {
    saldo.set(`${s.produto_id}|${s.marca_id}`, Number(s.saldo ?? 0));
    marcasDoProduto.set(s.produto_id!, [...(marcasDoProduto.get(s.produto_id!) ?? []), s.marca_id!]);
  }
  const custoAtual = new Map((custos ?? []).map((c) => [c.produto_id!, Number(c.custo_com_ipi)]));
  const nomeMarca = new Map((marcas ?? []).map((m) => [m.id, m.nome]));

  const rejeitadas = [...lida.rejeitadas];
  const avisos: string[] = [];
  const itens = new Map<string, ItemConferencia>();
  let custosIgnorados = 0;
  let batemNoTotal = 0;

  for (const l of lida.itens) {
    // 1) Produto: pelo nome da aba + descrição (planilha de controle); pelo código; pela descrição (única;
    //    se houver um ativo e cadastros antigos inativos com o mesmo nome, fica o ativo).
    let p = l.aba && l.descricao ? porApelido.get(`${normalizarTexto(l.aba)}::${normalizarTexto(l.descricao)}`) : undefined;
    if (!p && l.codigo) p = porCodigo.get(normalizarTexto(l.codigo));
    if (!p && l.descricao) {
      const todos = porDescricao.get(normalizarTexto(l.descricao)) ?? [];
      const ativos = todos.filter((x) => x.ativo);
      const achados = ativos.length ? ativos : todos;
      if (achados.length > 1) {
        rejeitadas.push({ aba: l.aba, linha: l.linha, motivo: `Há ${achados.length} produtos com a descrição "${l.descricao}": coloque o código.` });
        continue;
      }
      p = achados[0];
    }
    let novo: ProdutoNovo | null = null;
    if (!p) {
      if (!podeCusto) {
        rejeitadas.push({
          aba: l.aba,
          linha: l.linha,
          motivo: `Produto não cadastrado (${l.codigo ?? l.descricao}). Peça para o Victor cadastrar, ou ele mesmo importa a planilha.`,
        });
        continue;
      }
      if (!l.descricao || l.descricao.length < 3) {
        rejeitadas.push({ aba: l.aba, linha: l.linha, motivo: `Código ${l.codigo} não existe no sistema e a linha não tem descrição para cadastrar.` });
        continue;
      }
      const un = l.unidade && ["UN", "M", "MM"].includes(l.unidade) ? l.unidade : l.unidade ? null : "UN";
      if (!un) {
        rejeitadas.push({ aba: l.aba, linha: l.linha, motivo: `Unidade "${l.unidade}" inválida (use UN, M ou MM).` });
        continue;
      }
      const desc = l.descricao.replace(/\s+/g, " ").trim().toUpperCase();
      const dn = DN.exec(normalizarTexto(desc))?.[1];
      novo = { codigo: l.codigo?.toUpperCase() ?? null, descricao: desc, unidade: un, categoria: l.categoria?.toUpperCase() ?? null, dn: dn ? Number(dn) : null };
    }
    const unidade = p?.unidade ?? novo!.unidade;

    // 2) Marca (só precisa quando tem quantidade).
    let marcaId: number | null = null;
    if (l.quantidade !== null) {
      if (l.marca) {
        // Como a planilha do estoque escreve algumas marcas.
        const APELIDO_MARCA: Record<string, string> = { PAN: "PAM", INAP: "INAPI" };
        const nm = normalizarTexto(l.marca);
        const m = marcaPorNome.get(APELIDO_MARCA[nm] ?? nm) ?? (/^SEM\b|^-$/.test(nm) ? semMarca : undefined);
        if (!m) {
          rejeitadas.push({ aba: l.aba, linha: l.linha, motivo: `Marca "${l.marca}" não existe no sistema.` });
          continue;
        }
        marcaId = m.id;
      } else {
        const ms = p ? (marcasDoProduto.get(p.id) ?? []) : [];
        // Saldo em mais de uma marca e a planilha sem marca: se o total contado bate com o total do sistema,
        // não há o que ajustar; se não bate, não dá para saber de qual marca tirar/pôr.
        if (ms.length > 1 && p && l.quantidade === ms.reduce((a, m) => a + (saldo.get(`${p.id}|${m}`) ?? 0), 0)) {
          batemNoTotal++;
          continue;
        }
        if (ms.length > 1) {
          rejeitadas.push({
            aba: l.aba,
            linha: l.linha,
            motivo: `${p!.descricao} tem lançamento em mais de uma marca (${ms.map((x) => nomeMarca.get(x)).join(", ")}): diga a marca na planilha.`,
          });
          continue;
        }
        marcaId = ms[0] ?? semMarca?.id ?? null;
        if (marcaId === null) {
          rejeitadas.push({ aba: l.aba, linha: l.linha, motivo: "Item sem marca no sistema: diga a marca na planilha." });
          continue;
        }
      }
      const erro = validarQuantidade(l.quantidade, unidade as Unidade);
      if (erro && l.quantidade !== 0) {
        rejeitadas.push({ aba: l.aba, linha: l.linha, motivo: `${erro} (${l.quantidade} ${unidade})` });
        continue;
      }
    }

    // 3) Custo.
    let custo = l.custo;
    if (custo !== null && !podeCusto) {
      custosIgnorados++;
      custo = null;
    }
    if (custo !== null && custo > 10_000_000) {
      rejeitadas.push({ aba: l.aba, linha: l.linha, motivo: `Custo R$ ${custo} alto demais: confira.` });
      continue;
    }
    if (l.quantidade === null && custo === null) continue;

    // 4) Junta linhas repetidas do mesmo produto e marca.
    const chaveProduto = p?.id ?? `NOVO:${novo!.codigo ?? novo!.descricao}`;
    const chave = `${chaveProduto}|${marcaId ?? "-"}`;
    const onde = l.aba ? `${l.aba} ${l.linha}` : String(l.linha);
    const ja = itens.get(chave);
    if (ja) {
      ja.linhas.push(onde);
      if (l.quantidade !== null) {
        ja.contado = (ja.contado ?? 0) + l.quantidade;
        avisos.push(`${ja.descricao}${ja.marca ? ` (${ja.marca})` : ""} aparece nas linhas ${ja.linhas.join(", ")}: as quantidades foram somadas.`);
      }
      if (custo !== null) ja.custo = custo;
      continue;
    }
    itens.set(chave, {
      linhas: [onde],
      produtoId: p?.id ?? null,
      codigo: p?.codigo ?? novo!.codigo ?? "(novo)",
      descricao: p?.descricao ?? novo!.descricao,
      unidade,
      marcaId,
      marca: marcaId ? (nomeMarca.get(marcaId) ?? null) : null,
      saldoAtual: null,
      contado: l.quantidade,
      diferenca: null,
      custoAtual: p ? (custoAtual.get(p.id) ?? null) : null,
      custo,
      novo,
    });
  }

  const lista = [...itens.values()];
  for (const it of lista) {
    if (it.contado === null || it.marcaId === null) continue;
    it.saldoAtual = it.produtoId ? (saldo.get(`${it.produtoId}|${it.marcaId}`) ?? 0) : 0;
    it.diferenca = Math.round((it.contado - it.saldoAtual) * 1000) / 1000;
  }
  if (batemNoTotal) {
    avisos.push(
      `${batemNoTotal} ${batemNoTotal === 1 ? "item tem" : "itens têm"} saldo em mais de uma marca e a planilha não diz a marca, mas o total contado bate com o sistema: nada a ajustar.`,
    );
  }
  if (custosIgnorados) {
    avisos.unshift(
      `A coluna de custo foi ignorada em ${custosIgnorados} ${custosIgnorados === 1 ? "linha" : "linhas"}: custo quem grava é o Admin ou o Gerente.`,
    );
  }
  lista.sort((a, b) => a.descricao.localeCompare(b.descricao, "pt-BR", { numeric: true }));
  return { arquivo, hash, aba: lida.aba, colunas: lida.colunas, itens: lista, rejeitadas, avisos: [...new Set(avisos)], gravaCusto: podeCusto };
}
