"use client";

import { useActionState, useState } from "react";
import { useAvisar } from "@/components/feedback";
import { Botao } from "@/components/ui";
import { DESCRICAO_PAPEL, NOME_PAPEL, PAPEIS, type Papel } from "@/lib/papeis";
import { salvarUsuario } from "./acoes";

export interface UsuarioLinha {
  id: string;
  nome: string;
  email: string | null;
  celular: string | null;
  papel: Papel;
  ativo: boolean;
  criado_em: string;
  proposta_numero_inicial: number;
}

export function LinhaUsuario({
  u,
  euMesmo,
}: {
  u: UsuarioLinha;
  euMesmo: boolean;
}) {
  const avisar = useAvisar();
  const [estado, acao, salvando] = useActionState(
    async (
      anterior: Awaited<ReturnType<typeof salvarUsuario>>,
      form: FormData,
    ) => {
      const r = await salvarUsuario(anterior, form);
      if (r.ok)
        avisar(
          `Salvo: ${u.nome}, ${NOME_PAPEL[form.get("papel") as Papel] ?? "sem papel"}${form.get("ativo") === "on" ? "" : ", sem acesso"}.`,
        );
      return r;
    },
    {},
  );
  // Campos controlados: depois de salvar, o React limpa o formulário e voltava a mostrar o papel ANTIGO
  // (quem clicava "Salvar" de novo gravava o antigo por cima). Assim a tela mostra sempre o que foi escolhido.
  const [papel, setPapel] = useState<Papel>(u.papel);
  const [ativo, setAtivo] = useState(u.ativo);
  const [numero, setNumero] = useState(String(u.proposta_numero_inicial));
  const mudou =
    papel !== u.papel ||
    ativo !== u.ativo ||
    numero !== String(u.proposta_numero_inicial);
  return (
    <form action={acao} className="space-y-3 px-4 py-4">
      <input type="hidden" name="id" value={u.id} />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold">
            {u.nome}{" "}
            {euMesmo ? (
              <span className="text-xs font-normal text-texto-suave">
                (você)
              </span>
            ) : null}
          </p>
          <p className="truncate text-sm text-texto-suave">{u.email}</p>
          {u.celular ? (
            <p className="text-sm text-texto-suave">{u.celular}</p>
          ) : null}
        </div>
        {!u.ativo ? (
          <span className="shrink-0 rounded-full bg-alerta-fundo px-2 py-0.5 text-xs font-semibold text-alerta">
            Aguardando
          </span>
        ) : null}
      </div>
      <label className="flex items-center gap-2 text-sm">
        <span className="text-texto-suave">Propostas começam depois do nº</span>
        <input
          name="numero_inicial"
          inputMode="numeric"
          value={numero}
          onChange={(e) => setNumero(e.target.value)}
          className="num min-h-9 w-24 rounded-lg border border-borda bg-superficie px-2 text-right"
        />
      </label>
      <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-center">
        <label className="block">
          <span className="sr-only">Papel</span>
          <select
            name="papel"
            value={papel}
            onChange={(e) => setPapel(e.target.value as Papel)}
            disabled={euMesmo}
            className="min-h-11 w-full rounded-xl border border-borda bg-superficie px-3 text-sm"
          >
            {PAPEIS.map((p) => (
              <option key={p} value={p}>
                {NOME_PAPEL[p]}: {DESCRICAO_PAPEL[p]}
              </option>
            ))}
          </select>
          {euMesmo ? (
            <input type="hidden" name="papel" value={u.papel} />
          ) : null}
        </label>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="ativo"
            checked={ativo}
            onChange={(e) => setAtivo(e.target.checked)}
            disabled={euMesmo}
            className="size-5 accent-[var(--marca)]"
          />
          Acesso liberado
          {euMesmo ? <input type="hidden" name="ativo" value="on" /> : null}
        </label>
        <Botao
          type="submit"
          variante={mudou ? "primario" : "secundario"}
          disabled={salvando || !mudou}
        >
          {salvando ? "Salvando…" : mudou ? "Salvar" : "Salvo"}
        </Botao>
      </div>
      {estado.erro ? (
        <p className="text-sm text-perigo">{estado.erro}</p>
      ) : null}
    </form>
  );
}
