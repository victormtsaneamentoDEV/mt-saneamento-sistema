"use client";

import { useActionState } from "react";
import { Mail } from "lucide-react";
import { Aviso, Botao, Campo, Cartao } from "@/components/ui";
import { SITUACOES, TIPOS, TIPOS_CONTATO, linkEmail } from "@/lib/prospeccao";
import { registrarContato, registrarEmailApresentacao, salvarProspeccao } from "./acoes";

export interface DadosProspeccao {
  id?: number;
  nome?: string | null;
  tipo?: string | null;
  uf?: string | null;
  cidade?: string | null;
  prioridade?: string | null;
  situacao?: string | null;
  contato_nome?: string | null;
  email?: string | null;
  telefone?: string | null;
  site?: string | null;
  portal_compras?: string | null;
  produtos?: string | null;
  proxima_acao?: string | null;
  proxima_data?: string | null;
  observacoes?: string | null;
  cnpj?: string | null;
}

const caixa = "min-h-11 w-full rounded-xl border border-borda-forte bg-superficie px-3 text-base";

function Selecao({ rotulo, name, valor, opcoes }: { rotulo: string; name: string; valor: string; opcoes: Record<string, string> }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{rotulo}</span>
      <select name={name} defaultValue={valor} className={caixa}>
        {Object.entries(opcoes).map(([k, r]) => (
          <option key={k} value={k}>
            {r}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Cadastro e edição de um órgão/empresa da prospecção. */
export function FormProspeccao({ p = {}, editavel }: { p?: DadosProspeccao; editavel: boolean }) {
  const [estado, acao, salvando] = useActionState(salvarProspeccao, {});
  const v = (k: keyof DadosProspeccao) => (p[k] as string | null | undefined) ?? "";
  return (
    <Cartao className="p-4">
      <form action={acao} className="space-y-4">
        {p.id ? <input type="hidden" name="id" value={p.id} /> : null}
        <fieldset className="space-y-3" disabled={!editavel}>
          <Campo rotulo="Nome do órgão / empresa" name="nome" required defaultValue={v("nome")} autoFocus={!p.id} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Selecao rotulo="Tipo" name="tipo" valor={v("tipo") || "CONSTRUTORA"} opcoes={TIPOS} />
            <Selecao rotulo="Situação" name="situacao" valor={v("situacao") || "A_CONTATAR"} opcoes={SITUACOES} />
          </div>
          <div className="grid grid-cols-[1fr_5rem_6rem] gap-3">
            <Campo rotulo="Cidade" name="cidade" defaultValue={v("cidade")} />
            <Campo rotulo="UF" name="uf" maxLength={2} defaultValue={v("uf")} className="uppercase" />
            <Selecao rotulo="Prioridade" name="prioridade" valor={v("prioridade") || "B"} opcoes={{ A: "A (alta)", B: "B", C: "C" }} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Campo rotulo="Contato (nome / setor)" name="contato_nome" defaultValue={v("contato_nome")} />
            <Campo rotulo="Telefone" name="telefone" inputMode="tel" defaultValue={v("telefone")} />
          </div>
          <div className="grid gap-3 sm:grid-cols-[1fr_14rem]">
            <Campo rotulo="E-mail de compras" name="email" type="email" defaultValue={v("email")} />
            <Campo rotulo="CNPJ" name="cnpj" inputMode="numeric" defaultValue={v("cnpj")} ajuda="Só números; não repete" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Campo rotulo="Site" name="site" defaultValue={v("site")} />
            <Campo rotulo="Portal de compras / cadastro de fornecedor" name="portal_compras" defaultValue={v("portal_compras")} />
          </div>
          <Campo rotulo="O que pode comprar de nós" name="produtos" defaultValue={v("produtos")} ajuda="Ex.: tubos flangeados, linha PAM, válvulas" />
          <div className="grid gap-3 sm:grid-cols-[1fr_11rem]">
            <Campo rotulo="Próxima ação" name="proxima_acao" defaultValue={v("proxima_acao")} ajuda="Ex.: ligar para compras, enviar documentos" />
            <Campo rotulo="Data" name="proxima_data" type="date" defaultValue={v("proxima_data")} />
          </div>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Observações</span>
            <textarea name="observacoes" rows={3} defaultValue={v("observacoes")} className="w-full rounded-xl border border-borda-forte bg-superficie p-3 text-base" />
          </label>
        </fieldset>
        {editavel ? (
          <Botao type="submit" className="w-full" disabled={salvando}>
            {salvando ? "Salvando…" : p.id ? "Salvar" : "Cadastrar"}
          </Botao>
        ) : null}
        {estado.erro ? <Aviso tipo="erro">{estado.erro}</Aviso> : null}
        {estado.ok ? <Aviso tipo="ok">{estado.ok}</Aviso> : null}
      </form>
    </Cartao>
  );
}

/** Registrar ligação/e-mail/reunião; pode já mudar a situação e marcar a próxima ação. */
export function FormContato({ id, situacao }: { id: number; situacao: string }) {
  const [estado, acao, salvando] = useActionState(registrarContato, {});
  return (
    <form action={acao} className="space-y-3 p-4 md:p-[18px]">
      <input type="hidden" name="id" value={id} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Selecao rotulo="Como foi" name="tipo" valor="LIGACAO" opcoes={TIPOS_CONTATO} />
        <Selecao rotulo="Situação depois do contato" name="situacao" valor={situacao} opcoes={SITUACOES} />
      </div>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">O que foi falado / feito</span>
        <textarea name="resumo" rows={2} required className="w-full rounded-xl border border-borda-forte bg-superficie p-3 text-base" />
      </label>
      <div className="grid gap-3 sm:grid-cols-[1fr_11rem]">
        <Campo rotulo="Próxima ação (opcional)" name="proxima_acao" />
        <Campo rotulo="Data" name="proxima_data" type="date" />
      </div>
      <Botao type="submit" variante="secundario" className="w-full" disabled={salvando}>
        {salvando ? "Registrando…" : "Registrar contato"}
      </Botao>
      {estado.erro ? <Aviso tipo="erro">{estado.erro}</Aviso> : null}
      {estado.ok ? <Aviso tipo="ok">{estado.ok}</Aviso> : null}
    </form>
  );
}

/** Abre o e-mail de apresentação pronto no programa de e-mail de quem clicou e registra no histórico. */
export function BotaoEmailApresentacao({ id, para, assunto, corpo }: { id: number; para: string; assunto: string; corpo: string }) {
  return (
    <a
      href={linkEmail(para, assunto, corpo)}
      onClick={() => void registrarEmailApresentacao(id)}
      className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-marca px-4 text-sm font-semibold text-sobre-marca hover:bg-marca-forte"
    >
      <Mail className="size-4" aria-hidden /> Enviar e-mail de apresentação
    </a>
  );
}

/** Sem e-mail cadastrado: copia o texto para colar no WhatsApp ou no formulário do portal. */
export function CopiarTexto({ texto }: { texto: string }) {
  return (
    <button
      type="button"
      onClick={() => void navigator.clipboard?.writeText(texto)}
      className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-borda-forte bg-superficie px-4 text-sm font-semibold hover:bg-superficie-2"
    >
      Copiar texto da apresentação
    </button>
  );
}
