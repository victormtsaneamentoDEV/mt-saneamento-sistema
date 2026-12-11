import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Aviso, Cartao, Painel, Pilula, Titulo } from "@/components/ui";
import { BASE_PUBLICA, lerConfigCampanha, servicoEmailConfigurado, vendedoresCampanha } from "@/lib/campanha/dados";
import { LISTA_MODELOS, montarEmailApresentacao, modeloDoMes, nomeBonito, type ModeloId } from "@/lib/campanha/email";
import { inteiro } from "@/lib/formato";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { BotaoAtualizar } from "./botao-atualizar";
import { EnviarTeste } from "./teste";

export const metadata: Metadata = { title: "E-mail para clientes" };
export const dynamic = "force-dynamic";


export default async function Campanha({ searchParams }: { searchParams: Promise<{ v?: string; m?: string }> }) {
  const s = await exigirSessaoAtiva();
  if (s.papel !== "admin" && s.papel !== "gerente") redirect("/mais");
  const sp = await searchParams;
  const supabase = await clienteServidor();
  const [cfg, { data: linhas }, { count: descadastrados }, { data: envios }] = await Promise.all([
    lerConfigCampanha(supabase),
    supabase.from("campanha_destinatarios").select("vendedor_id, cliente_id").is("descadastrado_em", null).range(0, 4999),
    supabase.from("campanha_destinatarios").select("email", { count: "exact", head: true }).not("descadastrado_em", "is", null),
    supabase.from("campanha_envios").select("tipo, status, enviado_em").order("enviado_em", { ascending: false }).limit(1),
  ]);
  const porVendedor = new Map<string, { emails: number; clientes: Set<number> }>();
  for (const l of linhas ?? []) {
    const x = porVendedor.get(l.vendedor_id) ?? { emails: 0, clientes: new Set<number>() };
    x.emails++;
    if (l.cliente_id) x.clientes.add(l.cliente_id);
    porVendedor.set(l.vendedor_id, x);
  }
  const vendedores = await vendedoresCampanha(supabase, [...porVendedor.keys()]);
  const ids = [...porVendedor.keys()].sort((a, b) => (vendedores.get(a)?.nome ?? "").localeCompare(vendedores.get(b)?.nome ?? ""));
  const escolhido = ids.includes(sp.v ?? "") ? sp.v! : ids[0];
  const vend = escolhido ? vendedores.get(escolhido) : undefined;
  const doMes = modeloDoMes();
  const modelo: ModeloId = LISTA_MODELOS.find((x) => x.id === sp.m)?.id ?? doMes;
  const previa = vend
    ? montarEmailApresentacao({ razaoSocial: "CONSTRUTORA EXEMPLO LTDA", vendedor: vend, base: BASE_PUBLICA, linkDescadastro: `${BASE_PUBLICA}/descadastrar/exemplo`, modelo })
    : null;
  const q = (v: string | undefined, m: string) => `/mais/campanha?${new URLSearchParams({ ...(v ? { v } : {}), m }).toString()}`;
  const total = linhas?.length ?? 0;
  const servico = servicoEmailConfigurado();

  return (
    <>
      <Titulo voltar="/mais" subtitulo="Apresentação da MT, 1 vez por mês para cada cliente; a arte muda a cada mês">
        E-mail para clientes
      </Titulo>

      <section className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { r: "Situação", v: cfg.ativa ? "Ligado" : "Desligado", d: cfg.ativa ? `${cfg.lote} por dia útil às ${cfg.hora}h` : "liga depois do teste aprovado" },
          { r: "Destinatários", v: inteiro(total), d: "e-mails, sem repetir" },
          { r: "Saíram da lista", v: inteiro(descadastrados ?? 0), d: "pelo link do e-mail" },
          { r: "Último envio", v: envios?.[0] ? new Date(envios[0].enviado_em).toLocaleDateString("pt-BR") : "—", d: envios?.[0] ? envios[0].tipo.toLowerCase() : "nenhum ainda" },
        ].map((n) => (
          <Cartao key={n.r} className="grid gap-1 p-4 md:px-[18px]">
            <span className="text-[13px] text-texto-suave">{n.r}</span>
            <span className="num text-2xl font-bold tracking-tight">{n.v}</span>
            <span className="text-[13px] text-texto-suave">{n.d}</span>
          </Cartao>
        ))}
      </section>

      {!servico ? (
        <div className="mb-5">
          <Aviso>
            O serviço de envio de e-mail ainda não está ligado. Na Vercel, no projeto mt-saneamento-sistema: Integrations →
            Marketplace → Messaging → Resend, ligado ao projeto. Depois disso o botão &quot;Enviar teste&quot; funciona.
          </Aviso>
        </div>
      ) : null}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div className="grid gap-6">
          <Painel titulo="Divisão por vendedor" extra={`${inteiro(total)} e-mails`}>
            <ul className="divide-y divide-borda">
              {ids.map((id) => {
                const v = vendedores.get(id);
                const x = porVendedor.get(id)!;
                return (
                  <li key={id} className="flex items-center justify-between gap-3 px-4 py-3 md:px-[18px]">
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{nomeBonito(v?.nome ?? "—")}</span>
                      <span className="block truncate text-[13px] text-texto-suave">{v?.email || "sem e-mail em Meus dados da proposta"}</span>
                    </span>
                    <span className="num shrink-0 text-right text-sm">
                      <b>{inteiro(x.emails)}</b> e-mails
                      <span className="block text-[12px] text-texto-suave">{inteiro(x.clientes.size)} clientes</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </Painel>
          <Painel titulo="Enviar teste">
            <div className="p-4 md:p-[18px]">
              <EnviarTeste
                vendedores={ids.map((id) => ({ id, email: vendedores.get(id)?.email ?? "" }))}
                modelo={modelo}
                padrao="vendas3@mtsaneamento.com.br"
              />
              <p className="mt-2 text-[13px] text-texto-suave">Vai com o modelo selecionado na prévia e um cliente de exemplo. Não mexe na lista.</p>
            </div>
          </Painel>
          <Painel titulo="Como funciona">
            <ul className="space-y-2 p-4 text-sm text-texto-suave md:p-[18px]">
              <li>• Cada cliente fica sempre com o mesmo vendedor (o do último orçamento, ou dividido por igual entre os 4).</li>
              <li>• O nome do vendedor não aparece: o e-mail sai com o e-mail dele (a resposta do cliente cai lá) e o WhatsApp da empresa, (65) 3634-3194.</li>
              <li>• Todo e-mail tem o link &quot;sair da lista&quot;; quem sai não recebe mais.</li>
              <li>• {cfg.lote} e-mails por dia útil, misturando os 4 vendedores: a lista inteira recebe em cerca de 1 mês e recomeça (cada cliente a cada {cfg.dias_entre_envios} dias ou mais).</li>
              <li>• A arte muda a cada mês: {LISTA_MODELOS.map((x) => x.nome).join(" → ")} → volta ao começo. Este mês: <b>{LISTA_MODELOS.find((x) => x.id === doMes)?.nome}</b>.</li>
              <li>• Cliente novo com e-mail entra na lista ao tocar em &quot;Atualizar lista&quot;.</li>
            </ul>
            <div className="px-4 pb-4 md:px-[18px]">
              <BotaoAtualizar />
            </div>
          </Painel>
        </div>

        <Painel titulo="Prévia do e-mail" extra="cliente de exemplo">
          <div className="flex flex-wrap gap-2 px-4 pt-4 md:px-[18px]">
            {LISTA_MODELOS.map((x) => (
              <Pilula key={x.id} href={q(escolhido, x.id)} ativa={x.id === modelo}>
                {x.nome}
                {x.id === doMes ? " (este mês)" : ""}
              </Pilula>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 px-4 pt-2 md:px-[18px]">
            {ids.map((id) => (
              <Pilula key={id} href={q(id, modelo)} ativa={id === escolhido}>
                {vendedores.get(id)?.email || nomeBonito(vendedores.get(id)?.nome ?? "—")}
              </Pilula>
            ))}
          </div>
          {previa ? (
            <div className="p-4 md:p-[18px]">
              <p className="mb-2 text-sm">
                <span className="text-texto-suave">Assunto:</span> <b>{previa.assunto}</b>
              </p>
              <iframe title="Prévia do e-mail" srcDoc={previa.html} className="h-[1500px] w-full rounded-lg border border-borda bg-white" />
            </div>
          ) : (
            <p className="p-6 text-center text-sm text-texto-suave">
              Lista vazia. <Link href="/clientes" className="text-epoxi">Cadastre e-mails nos clientes</Link> e atualize a lista.
            </p>
          )}
        </Painel>
      </div>
    </>
  );
}
