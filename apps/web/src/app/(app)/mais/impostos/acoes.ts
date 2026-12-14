"use server";

import { revalidatePath } from "next/cache";
import { CONFIG_RESULTADO_PADRAO, type ConfigResultado } from "@mt-saneamento/regras";
import { lerQuantidade } from "@/lib/quantidade";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { UFS } from "./ufs";

const CAMPOS = ["pis", "cofins", "icms", "reducao_icms", "icms_sem_ipi", "reducao_icms_sem_ipi", "ipi", "ipi_parafuso", "frete_cif", "despesas", "meta_lucro", "icms_interestadual", "reducao_icms_interestadual", "irpj_csll"] as const;

/** "0,65" (%) → 0.0065. Aceita "12", "3,25", "0,65". */
function pct(v: FormDataEntryValue | null): number | null {
  const n = lerQuantidade(String(v ?? "").replace("%", ""));
  if (n === null || n < 0 || n >= 100) return null;
  return Math.round(n * 100) / 10000;
}

/** Salva os percentuais do resultado líquido e o ICMS interno por estado (só admin — regra do banco). */
export async function salvarImpostos(_: unknown, fd: FormData): Promise<{ erro?: string; ok?: string }> {
  const s = await exigirSessaoAtiva();
  if (s.papel !== "admin") return { erro: "Só o administrador muda os impostos." };
  const cfg: ConfigResultado = { ...CONFIG_RESULTADO_PADRAO };
  // Chave liga/desliga ao lado de cada um (Victor, 27/11/2026): desligado = 0 na conta; o número fica guardado.
  const guardados: Record<string, number> = {};
  for (const c of CAMPOS) {
    const v = pct(fd.get(c));
    if (v === null) return { erro: `Percentual inválido em "${c}". Use número, ex.: 3,25` };
    if (fd.get(`liga_${c}`) === "on") cfg[c] = v;
    else {
      cfg[c] = 0;
      guardados[c] = v;
    }
  }
  cfg.guardados = guardados;
  cfg.sem_ipi = String(fd.get("sem_ipi") ?? "")
    .split(/[\n,;]+/)
    .map((x) => x.trim().toUpperCase())
    .filter(Boolean);
  const uf: Record<string, number> = {};
  const fcp: Record<string, number> = {};
  for (const u of UFS) {
    const v = pct(fd.get(`uf_${u}`));
    if (v === null) return { erro: `ICMS interno de ${u} inválido.` };
    uf[u] = v;
    // Fundo de pobreza do estado (Victor, 10/12/2026): somado ao DIFAL (2% na maioria; RJ 4%). Vazio = 0.
    const f = String(fd.get(`fcp_${u}`) ?? "").trim() === "" ? 0 : pct(fd.get(`fcp_${u}`));
    if (f === null || f > 0.1) return { erro: `Fundo de pobreza de ${u} inválido.` };
    if (f > 0) fcp[u] = f;
  }
  const supabase = await clienteServidor();
  const { error } = await supabase.from("configuracoes").upsert([
    { chave: "resultado_liquido", valor: cfg as never, descricao: "Percentuais do resultado líquido do orçamento (fração da nota de venda)" },
    { chave: "icms_interno_uf", valor: uf as never, descricao: "ICMS interno de cada estado (tabela de alíquotas, diagonal); DIFAL = estado − 12% + fundo de pobreza (fcp_uf)" },
    { chave: "fcp_uf", valor: fcp as never, descricao: "Fundo de pobreza (FCP) somado ao DIFAL por estado de destino (fração, ex.: 0.02)" },
  ]);
  if (error) return { erro: "Não foi possível salvar." };
  revalidatePath("/mais/impostos");
  return { ok: "Salvo. Os orçamentos usam os novos valores quando forem salvos de novo." };
}

/** Meta do mês (Victor, 09/12/2026): faturamento, lucro líquido e o mês em que passa a valer (só admin). */
export async function salvarMeta(_: unknown, fd: FormData): Promise<{ erro?: string; ok?: string }> {
  const s = await exigirSessaoAtiva();
  if (s.papel !== "admin") return { erro: "Só o administrador muda a meta." };
  const faturamento = lerQuantidade(String(fd.get("faturamento") ?? "").replace(/R\$|\s|\./g, ""));
  const lucro = pct(fd.get("lucro"));
  const inicio = String(fd.get("inicio") ?? "");
  if (faturamento === null || faturamento <= 0) return { erro: "Faturamento inválido. Ex.: 2000000" };
  if (lucro === null) return { erro: "Lucro inválido. Ex.: 20" };
  if (!/^\d{4}-\d{2}$/.test(inicio)) return { erro: "Escolha o mês em que a meta começa." };
  const { error } = await (await clienteServidor()).from("configuracoes").upsert({
    chave: "meta_mensal",
    valor: { ativa: fd.get("ativa") === "on", faturamento, lucro, inicio } as never,
    descricao: "Meta do mês: faturamento (aprovação), lucro líquido sobre a nota e mês de início",
  });
  if (error) return { erro: "Não foi possível salvar." };
  revalidatePath("/mais/impostos");
  revalidatePath("/");
  return { ok: "Meta salva." };
}

/* ------------------------------------------------ Prazos dos pedidos (alertas de atraso) ------------------------------------------------ */

export type PrazosPedido = { financeiro: number; separacao: number; fabricacao: number; paletizacao: number; aviso_entrega: number };

const PRAZOS_PADRAO: PrazosPedido = { financeiro: 1, separacao: 2, fabricacao: 5, paletizacao: 1, aviso_entrega: 3 };

export async function lerPrazos(v: unknown): Promise<PrazosPedido> {
  const o = (v ?? {}) as Partial<Record<keyof PrazosPedido, unknown>>;
  const r = { ...PRAZOS_PADRAO };
  for (const k of Object.keys(r) as Array<keyof PrazosPedido>) {
    const n = Number(o[k]);
    if (Number.isInteger(n) && n >= 0) r[k] = n;
  }
  return r;
}

export async function salvarPrazos(_: unknown, fd: FormData): Promise<{ erro?: string; ok?: string }> {
  const s = await exigirSessaoAtiva();
  if (s.papel !== "admin") return { erro: "Só o administrador muda os prazos." };
  const valor = { ...PRAZOS_PADRAO };
  for (const k of Object.keys(valor) as Array<keyof PrazosPedido>) {
    const n = Number(String(fd.get(k) ?? "").trim());
    if (!Number.isInteger(n) || n < 0 || n > 60) return { erro: "Use dias inteiros de 0 a 60." };
    valor[k] = n;
  }
  const { error } = await (await clienteServidor()).from("configuracoes").upsert({
    chave: "prazos_pedido",
    valor: valor as never,
    descricao: "Prazos dos pedidos em dias úteis (alertas de atraso por setor)",
  });
  if (error) return { erro: "Não foi possível salvar." };
  revalidatePath("/mais/impostos");
  return { ok: "Prazos salvos." };
}
