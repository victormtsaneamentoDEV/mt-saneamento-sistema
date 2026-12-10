import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Download, FileText } from "lucide-react";
import { Painel, Titulo, cx } from "@/components/ui";
import { GRUPOS, LINK_PACOTE, TIPOS_DOCUMENTO, ehChaveDocumento, hojeCuiaba, situacaoDocumento, type Grupo } from "@/lib/documentos";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { apagarDocumento } from "./acoes";
import { FormDocumento, Renovar } from "./form";

export const metadata: Metadata = { title: "Documentos da empresa" };
export const dynamic = "force-dynamic";

const COR = {
  valido: "bg-ok-fundo text-ok",
  vencendo: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  vencido: "bg-perigo-fundo text-perigo",
  sem_validade: "bg-superficie-2 text-texto-suave",
} as const;

const br = (iso: string | null) => (iso ? iso.split("-").reverse().join("/") : "");

export default async function Documentos() {
  const s = await exigirSessaoAtiva();
  if (!["admin", "gerente", "vendas", "financeiro"].includes(s.papel)) redirect("/");
  const supabase = await clienteServidor();
  const { data } = await supabase.from("documentos_empresa").select("id, tipo, nome, emissao, validade, arquivo, arquivo_nome, observacoes").order("nome");
  const docs = data ?? [];
  const hoje = hojeCuiaba();
  const apaga = ["admin", "gerente", "financeiro"].includes(s.papel);
  const vencidos = docs.filter((d) => situacaoDocumento(d.validade, hoje) === "vencido").length;
  const vencendo = docs.filter((d) => situacaoDocumento(d.validade, hoje) === "vencendo").length;
  const tem = new Set(docs.map((d) => d.tipo));
  const faltam = Object.entries(TIPOS_DOCUMENTO).filter(
    ([k, t]) => !tem.has(k) && k !== "outro" && !["procuracao", "licenca_ambiental", "registro_crea", "caufesp"].includes(k) && t.grupo !== "DECLARACAO",
  );
  const grupoDe = (tipo: string): Grupo => (ehChaveDocumento(tipo) ? TIPOS_DOCUMENTO[tipo].grupo : "CADASTRO");

  return (
    <>
      <Titulo voltar="/mais" subtitulo="Certidões e documentos para licitação, com validade. Avisa no celular 15 dias antes de vencer e quando vence.">
        Documentos da empresa
      </Titulo>

      <div className="mb-4 grid gap-2 sm:grid-cols-3">
        <div className="rounded-[10px] border border-borda bg-superficie p-3">
          <p className="text-xs text-texto-suave">Cadastrados</p>
          <p className="num text-xl font-bold">{docs.length}</p>
        </div>
        <div className={cx("rounded-[10px] border border-borda p-3", vencendo ? COR.vencendo : "bg-superficie")}>
          <p className="text-xs">Vencem em até 15 dias</p>
          <p className="num text-xl font-bold">{vencendo}</p>
        </div>
        <div className={cx("rounded-[10px] border border-borda p-3", vencidos ? COR.vencido : "bg-superficie")}>
          <p className="text-xs">Vencidos</p>
          <p className="num text-xl font-bold">{vencidos}</p>
        </div>
      </div>

      <a
        href={LINK_PACOTE} download
        className="mb-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-marca px-4 text-sm font-semibold text-sobre-marca hover:bg-marca-forte"
      >
        <Download className="size-4" aria-hidden /> Baixar pacote de habilitação (.zip com os válidos)
      </a>

      {Object.entries(GRUPOS).map(([g, rotulo]) => {
        const doGrupo = docs.filter((d) => grupoDe(d.tipo) === g);
        const falta = faltam.filter(([, t]) => t.grupo === g);
        if (!doGrupo.length && !falta.length) return null;
        return (
          <Painel key={g} titulo={rotulo} extra={`${doGrupo.length}`} className="mb-4">
            <div className="divide-y divide-borda">
              {doGrupo.map((d) => {
                const sit = situacaoDocumento(d.validade, hoje);
                return (
                  <div key={d.id} className="px-4 py-3 md:px-[18px]">
                    <div className="flex flex-wrap items-center gap-2">
                      <FileText className="size-4 shrink-0 text-epoxi" aria-hidden />
                      <span className="min-w-0 flex-1 text-sm font-semibold">{d.nome}</span>
                      <span className={cx("rounded-full px-2 py-0.5 text-xs font-semibold", COR[sit])}>
                        {sit === "sem_validade" ? "não vence" : sit === "vencido" ? `vencido em ${br(d.validade)}` : `válido até ${br(d.validade)}`}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-texto-suave">
                      {[d.emissao ? `emitido em ${br(d.emissao)}` : "", d.observacoes].filter(Boolean).join(" · ")}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-4">
                      {d.arquivo ? (
                        <a href={`/api/documentos/${d.id}`} target="_blank" rel="noopener" className="text-sm font-semibold text-marca">
                          Abrir arquivo
                        </a>
                      ) : null}
                      <Renovar d={{ id: d.id, tipo: d.tipo, nome: d.nome, emissao: d.emissao, validade: d.validade, observacoes: d.observacoes }} />
                      {apaga ? (
                        <form action={apagarDocumento}>
                          <input type="hidden" name="id" value={d.id} />
                          <button className="text-sm text-perigo">Apagar</button>
                        </form>
                      ) : null}
                    </div>
                  </div>
                );
              })}
              {falta.map(([k, t]) => (
                <div key={k} className="px-4 py-2.5 text-sm text-texto-suave md:px-[18px]">
                  Falta cadastrar: {t.nome}
                </div>
              ))}
            </div>
          </Painel>
        );
      })}

      <Painel titulo="Cadastrar documento">
        <div className="p-4 md:p-[18px]">
          <FormDocumento />
        </div>
      </Painel>
    </>
  );
}
