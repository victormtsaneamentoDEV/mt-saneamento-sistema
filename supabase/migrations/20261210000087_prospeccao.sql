-- Prospecção de compradores (Victor, 10/12/2026, a partir da pesquisa do chefe no ChatGPT sobre licitações de
-- saneamento): carteira de companhias estaduais, serviços municipais (SAAE/DAE), concessionárias privadas e
-- construtoras, com a situação do cadastro/homologação, contato, próxima ação (com data) e o histórico de contatos.
-- Admin, Gerente e Vendas veem e mexem; apagar só Admin/Gerente.

create table if not exists public.prospeccao (
  id bigint generated always as identity primary key,
  nome text not null check (length(trim(nome)) > 1),
  tipo text not null default 'COMPANHIA'
    check (tipo in ('COMPANHIA', 'MUNICIPAL', 'CONCESSIONARIA', 'CONSTRUTORA', 'OUTRO')),
  uf text check (uf ~ '^[A-Z]{2}$'),
  cidade text,
  prioridade text not null default 'B' check (prioridade in ('A', 'B', 'C')),
  situacao text not null default 'A_CONTATAR'
    check (situacao in ('A_CONTATAR', 'CONTATADO', 'CADASTRO_ANDAMENTO', 'CADASTRADO', 'HOMOLOGADO', 'FORNECENDO', 'SEM_INTERESSE')),
  contato_nome text,
  email text,
  telefone text,
  site text,
  portal_compras text,
  produtos text,                 -- o que pode comprar de nós (tubos flangeados, PAM, válvulas…)
  proxima_acao text,
  proxima_data date,
  observacoes text,
  responsavel uuid references public.perfis (id),
  cliente_id bigint references public.clientes (id) on delete set null,
  criado_por uuid references public.perfis (id) default auth.uid(),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
-- Nunca duplica: mesmo nome (sem acento/caixa/espaços) no mesmo estado.
create unique index if not exists prospeccao_nome_uf
  on public.prospeccao (lower(regexp_replace(nome, '\s+', ' ', 'g')), coalesce(uf, ''));
create index if not exists prospeccao_proxima on public.prospeccao (proxima_data);

create table if not exists public.prospeccao_contatos (
  id bigint generated always as identity primary key,
  prospeccao_id bigint not null references public.prospeccao (id) on delete cascade,
  tipo text not null default 'OUTRO' check (tipo in ('EMAIL', 'LIGACAO', 'WHATSAPP', 'REUNIAO', 'VISITA', 'CADASTRO', 'OUTRO')),
  resumo text not null check (length(trim(resumo)) > 0),
  criado_por uuid references public.perfis (id) default auth.uid(),
  criado_em timestamptz not null default now()
);
create index if not exists prospeccao_contatos_p on public.prospeccao_contatos (prospeccao_id, criado_em desc);

alter table public.prospeccao enable row level security;
alter table public.prospeccao_contatos enable row level security;

drop policy if exists prospeccao_ver on public.prospeccao;
create policy prospeccao_ver on public.prospeccao for select to authenticated using (public.tem_papel('admin', 'gerente', 'vendas'));
drop policy if exists prospeccao_criar on public.prospeccao;
create policy prospeccao_criar on public.prospeccao for insert to authenticated with check (public.tem_papel('admin', 'gerente', 'vendas'));
drop policy if exists prospeccao_alterar on public.prospeccao;
create policy prospeccao_alterar on public.prospeccao for update to authenticated
  using (public.tem_papel('admin', 'gerente', 'vendas')) with check (public.tem_papel('admin', 'gerente', 'vendas'));
drop policy if exists prospeccao_apagar on public.prospeccao;
create policy prospeccao_apagar on public.prospeccao for delete to authenticated using (public.tem_papel('admin', 'gerente'));

drop policy if exists prospeccao_contatos_ver on public.prospeccao_contatos;
create policy prospeccao_contatos_ver on public.prospeccao_contatos for select to authenticated using (public.tem_papel('admin', 'gerente', 'vendas'));
drop policy if exists prospeccao_contatos_criar on public.prospeccao_contatos;
create policy prospeccao_contatos_criar on public.prospeccao_contatos for insert to authenticated
  with check (public.tem_papel('admin', 'gerente', 'vendas') and criado_por = auth.uid());
drop policy if exists prospeccao_contatos_apagar on public.prospeccao_contatos;
create policy prospeccao_contatos_apagar on public.prospeccao_contatos for delete to authenticated
  using (criado_por = auth.uid() or public.tem_papel('admin', 'gerente'));

revoke all on public.prospeccao, public.prospeccao_contatos from anon;
grant select, insert, update, delete on public.prospeccao, public.prospeccao_contatos to authenticated;

-- atualizado_em sozinho.
create or replace function public.prospeccao_atualizado() returns trigger
language plpgsql set search_path = public as $$
begin
  new.atualizado_em := now();
  return new;
end $$;
drop trigger if exists prospeccao_atualizado on public.prospeccao;
create trigger prospeccao_atualizado before update on public.prospeccao for each row execute function public.prospeccao_atualizado();
revoke execute on function public.prospeccao_atualizado() from public, anon, authenticated;
