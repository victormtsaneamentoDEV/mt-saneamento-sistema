import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Aviso, Painel, Titulo } from "@/components/ui";
import { SITUACOES, TIPOS, emailApresentacao, ehSituacao, ehTipo, filtroOrigem } from "@/lib/prospeccao";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { EnviarPeloSistema, GrupoCco } from "./lote";

export const metadata: Metadata = { title: "Apresentação em lote" };
export const dynamic = "force-dynamic";

/** Quantos endereços por e-mail em cópia oculta (provedores bloqueiam muitos destinatários de uma vez). */
const POR_GRUPO = 40;

/**
 * Envio da apresentação para vários de uma vez (Victor, 10/12/2026): usa os mesmos filtros da carteira. Só entra quem
 * tem e-mail, não pediu para sair e não está "sem interesse". Dois jeitos: pelo e-mail de quem envia (grupos em Cco)
 * ou pelo sistema (um e-mail para cada, com "sair da lista"; precisa do serviço de e-mail ligado).
 */
export default async function Lote({ searchParams }: { searchParams: Promise<{ q?: string; tipo?: string; sit?: string; uf?: string; origem?: string }> }) {
  const s = await exigirSessaoAtiva();
  if (!["admin", "gerente", "vendas"].includes(s.papel)) redirect("/");
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 80);
  const tipo = sp.tipo && ehTipo(sp.tipo) ? sp.tipo : "";
  const sit = sp.sit && ehSituacao(sp.sit) ? sp.sit : "";
  const uf = (sp.uf ?? "").toUpperCase().slice(0, 2);
  const origem = sp.origem === "AUTO" || sp.origem === "MANUAL" ? sp.origem : "";

  const supabase = await clienteServidor();
  let consulta = supabase
    .from("prospeccao")
    .select("id, nome, uf, email, situacao")
    .not("email", "is", null)
    .is("descadastrado_em", null)
    .neq("situacao", "SEM_INTERESSE")
    .order("prioridade")
    .order("compras_valor", { ascending: false })
    .limit(500);
  if (q) {
    const t = q.replace(/[%,()]/g, " ");
    consulta = consulta.or(`nome.ilike.%${t}%,cidade.ilike.%${t}%,produtos.ilike.%${t}%`);
  }
  if (tipo) consulta = consulta.eq("tipo", tipo);
  if (uf) consulta = consulta.eq("uf", uf);
  if (sit) consulta = consulta.eq("situacao", sit);
  if (origem) consulta = consulta.in("origem", filtroOrigem(origem));
  const [{ data }, { data: eu }] = await Promise.all([
    consulta,
    supabase.from("perfis").select("nome, celular, email, proposta_nome, proposta_celular, proposta_email").eq("id", s.usuarioId).maybeSingle(),
  ]);
  // Um e-mail por endereço (dois órgãos com o mesmo e-mail recebem uma vez só).
  const vistos = new Set<string>();
  const lista = (data ?? []).filter((p) => {
    const e = (p.email ?? "").toLowerCase();
    if (!e || vistos.has(e)) return false;
    vistos.add(e);
    return true;
  });
  const email = emailApresentacao({
    nome: eu?.proposta_nome || eu?.nome || s.nome,
    celular: eu?.proposta_celular || eu?.celular,
    email: eu?.proposta_email || eu?.email || s.email,
  });
  const grupos: (typeof lista)[] = [];
  for (let i = 0; i < lista.length; i += POR_GRUPO) grupos.push(lista.slice(i, i + POR_GRUPO));
  const filtros = [origem === "AUTO" ? "captados sozinhos" : origem === "MANUAL" ? "cadastrados à mão" : "", tipo ? TIPOS[tipo] : "", uf, sit ? SITUACOES[sit] : "", q ? `“${q}”` : ""]
    .filter(Boolean)
    .join(" · ");
  const sistemaLigado = !!process.env.RESEND_API_KEY;

  return (
    <>
      <Titulo voltar="/prospeccao" subtitulo={`${lista.length} com e-mail${filtros ? ` · ${filtros}` : " · toda a carteira"} (até 500 por vez)`}>
        Apresentação em lote
      </Titulo>

      {!lista.length ? (
        <Aviso>Ninguém com e-mail nesses filtros. Volte e mude os filtros, ou espere o robô buscar os contatos pelo CNPJ (2 vezes por dia).</Aviso>
      ) : (
        <>
          <Painel titulo="Pelo sistema (recomendado)" className="mb-4">
            <div className="space-y-2 p-4 md:p-[18px]">
              {sistemaLigado ? (
                <EnviarPeloSistema ids={lista.map((p) => p.id)} />
              ) : (
                <p className="text-sm text-texto-suave">
                  O serviço de e-mail do sistema ainda não está ligado (o mesmo da campanha mensal). Quando ligar, aparece aqui o botão para mandar um e-mail
                  para cada um, com o link “sair da lista”. Enquanto isso, use os grupos abaixo pelo seu e-mail.
                </p>
              )}
            </div>
          </Painel>

          <Painel titulo="Pelo seu e-mail (cópia oculta)" extra={`${grupos.length} ${grupos.length === 1 ? "grupo" : "grupos"} de até ${POR_GRUPO}`}>
            <div className="space-y-3 p-4 md:p-[18px]">
              <p className="text-sm text-texto-suave">
                Cada botão abre o seu programa de e-mail com o texto pronto e os endereços em <b>Cco</b> (um não vê o outro). Confira e envie; ao abrir, fica no
                histórico de cada um e “a contatar” vira “contatado”. Mande no máximo uns 3 grupos por dia para o seu e-mail não ser marcado como spam.
              </p>
              {grupos.map((g, i) => (
                <GrupoCco key={i} numero={i + 1} ids={g.map((p) => p.id)} emails={g.map((p) => p.email!)} nomes={g.map((p) => `${p.nome}${p.uf ? ` (${p.uf})` : ""}`)} assunto={email.assunto} corpo={email.corpo} />
              ))}
            </div>
          </Painel>
        </>
      )}
    </>
  );
}
