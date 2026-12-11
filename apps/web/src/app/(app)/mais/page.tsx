import type { Metadata } from "next";
import Link from "next/link";
import { Bell, ChevronRight, MonitorPlay, Mail, Contact, DatabaseBackup, Gavel, LifeBuoy, Sparkles, FileBarChart, IdCard, ListTodo, LogOut, Tags, Users, Percent, Target, FolderCheck, Factory } from "lucide-react";
import { Cartao, Painel, Titulo, iniciais } from "@/components/ui";
import { ehAdmin, NOME_PAPEL, veCusto } from "@/lib/papeis";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { sair } from "../../(publico)/acoes";

export const metadata: Metadata = { title: "Mais" };

export default async function Mais() {
  const s = await exigirSessaoAtiva();
  const itens = [
    { href: "/mais/ajuda", rotulo: "Guia rápido", icone: LifeBuoy },
    ...(veCusto(s.papel) ? [{ href: "/clientes", rotulo: "Clientes", icone: Contact }] : []),
    ...(["admin", "gerente", "vendas", "estoque", "financeiro", "leitura"].includes(s.papel) ? [{ href: "/fornecedores", rotulo: "Fornecedores", icone: Factory }] : []),
    { href: "/mais/relatorios", rotulo: "Relatórios (PDF e Excel)", icone: FileBarChart },
    { href: "/painel", rotulo: "Painéis para TV (diretoria, fábrica, estoque)", icone: MonitorPlay },
    { href: "/mais/notificacoes", rotulo: "Notificações no celular", icone: Bell },
    ...(["admin", "gerente", "vendas"].includes(s.papel) ? [{ href: "/licitacoes", rotulo: "Licitações (alerta do PNCP)", icone: Gavel }] : []),
    ...(["admin", "gerente", "vendas", "financeiro"].includes(s.papel) ? [{ href: "/documentos", rotulo: "Documentos da empresa (licitação)", icone: FolderCheck }] : []),
    ...(["admin", "gerente", "vendas"].includes(s.papel) ? [{ href: "/prospeccao", rotulo: "Prospecção (órgãos, SAAEs, concessionárias)", icone: Target }] : []),
    // Acertos de cadastro: Admin e Estoque (Leandro).
    ...(["admin", "estoque"].includes(s.papel) ? [{ href: "/mais/pendencias", rotulo: "Pendências do cadastro", icone: ListTodo }] : []),
    ...(veCusto(s.papel) ? [{ href: "/mais/tabelas", rotulo: "Tabelas de preço (PAM e Angolini)", icone: Tags }] : []),
    ...(veCusto(s.papel) ? [{ href: "/mais/impostos", rotulo: "Impostos e custos (resultado líquido)", icone: Percent }] : []),
    ...(["admin", "gerente", "vendas"].includes(s.papel) ? [{ href: "/mais/meus-dados", rotulo: "Meus dados da proposta", icone: IdCard }] : []),
    ...(["admin", "gerente"].includes(s.papel) ? [{ href: "/mais/campanha", rotulo: "E-mail para clientes", icone: Mail }] : []),
    ...(ehAdmin(s.papel) ? [{ href: "/mais/usuarios", rotulo: "Usuários e permissões", icone: Users }] : []),
    ...(ehAdmin(s.papel) ? [{ href: "/mais/backup", rotulo: "Backup (cópia de segurança)", icone: DatabaseBackup }] : []),
    ...(s.papel === "admin" ? [{ href: "/mais/ia", rotulo: "Inteligência artificial", icone: Sparkles }] : []),
  ];
  return (
    <>
      <Titulo subtitulo="Sua conta, ferramentas e configurações">Mais</Titulo>
      <Cartao className="mb-5 flex items-center gap-3 p-4 md:px-[18px]">
        <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-grafite text-sm font-bold text-white">{iniciais(s.nome)}</span>
        <span className="min-w-0">
          <span className="block truncate font-semibold">{s.nome}</span>
          <span className="block truncate text-sm text-texto-suave">
            {s.email} · {NOME_PAPEL[s.papel]}
          </span>
        </span>
      </Cartao>
      <Painel titulo="Ferramentas" extra={`${itens.length} itens`} className="mb-5">
        <div className="grid gap-2 p-4 sm:grid-cols-2 md:p-[18px]">
          {itens.map(({ href, rotulo, icone: Icone }) => (
            <Link key={href} href={href} className="flex min-h-14 items-center gap-3 rounded-lg border border-borda bg-fundo px-3.5 hover:border-epoxi">
              <Icone className="size-5 shrink-0 text-epoxi" aria-hidden />
              <span className="flex-1 text-sm font-semibold">{rotulo}</span>
              <ChevronRight className="size-4 shrink-0 text-texto-suave" aria-hidden />
            </Link>
          ))}
        </div>
      </Painel>
      <form action={sair}>
        <button className="flex min-h-12 w-full items-center justify-center gap-2 rounded-[10px] border border-borda bg-superficie text-sm font-semibold text-perigo">
          <LogOut className="size-4" aria-hidden /> Sair
        </button>
      </form>
    </>
  );
}
