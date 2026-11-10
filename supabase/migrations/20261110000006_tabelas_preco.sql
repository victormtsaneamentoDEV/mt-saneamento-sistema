-- =============================================================================
-- Fase 3 (parte 1): tabelas de preço dos fornecedores, com histórico.
-- Cada arquivo importado vira uma "tabela" (fornecedor + CIF/FOB + data de emissão).
-- O preço VIGENTE é o da tabela mais recente de cada fornecedor + modalidade.
-- Só quem vê custo (Admin, Gerente, Vendas, Leitura) enxerga; Admin, Gerente e Vendas importam.
-- =============================================================================

create type public.modalidade_preco as enum ('CIF', 'FOB');

create table public.tabelas_preco (
  id                 bigint generated always as identity primary key,
  marca_id           smallint not null references public.marcas (id),
  modalidade         public.modalidade_preco not null,
  emitida_em         date not null,
  registro           text not null default '',
  validade           text,
  condicao_pagamento text,
  condicao_entrega   text,
  arquivo            text,
  itens              integer not null default 0,
  importada_em       timestamptz not null default now(),
  importada_por      uuid default auth.uid() references auth.users (id),
  unique (marca_id, modalidade, emitida_em, registro)
);

create table public.tabelas_preco_itens (
  tabela_id     bigint not null references public.tabelas_preco (id) on delete cascade,
  codigo        text not null,
  item_tabela   integer,
  grupo         text,
  figura        text,
  descricao     text not null,
  usina         text,
  aplicacao     text,
  ncm           text,
  unidade       text not null,
  peso          numeric(12, 3),
  icms          numeric(6, 4),
  ipi           numeric(6, 4) not null check (ipi between 0 and 1),
  preco_sem_ipi numeric(14, 4) not null check (preco_sem_ipi >= 0),
  preco_com_ipi numeric(14, 4) not null check (preco_com_ipi >= 0),
  primary key (tabela_id, codigo)
);
create index tabelas_preco_itens_codigo_idx on public.tabelas_preco_itens (codigo);
create index tabelas_preco_itens_busca_idx on public.tabelas_preco_itens
  using gin (public.normalizar(codigo || ' ' || descricao) extensions.gin_trgm_ops);

alter table public.tabelas_preco enable row level security;
alter table public.tabelas_preco_itens enable row level security;

create policy tabelas_ler on public.tabelas_preco for select to authenticated
  using (public.tem_papel('admin', 'gerente', 'vendas', 'leitura'));
create policy tabelas_importar on public.tabelas_preco for insert to authenticated
  with check (public.tem_papel('admin', 'gerente', 'vendas'));
create policy tabelas_apagar on public.tabelas_preco for delete to authenticated
  using (public.tem_papel('admin'));
create policy tabelas_itens_ler on public.tabelas_preco_itens for select to authenticated
  using (public.tem_papel('admin', 'gerente', 'vendas', 'leitura'));
create policy tabelas_itens_importar on public.tabelas_preco_itens for insert to authenticated
  with check (public.tem_papel('admin', 'gerente', 'vendas'));

create trigger trg_audit_tabelas_preco after insert or update or delete on public.tabelas_preco
  for each row execute function public.auditar();

-- Tabela vigente de cada fornecedor + modalidade = a de emissão mais recente (empate: a importada por último).
create view public.tabelas_vigentes with (security_invoker = true) as
select distinct on (t.marca_id, t.modalidade) t.*
from public.tabelas_preco t
order by t.marca_id, t.modalidade, t.emitida_em desc, t.id desc;

create view public.precos_vigentes with (security_invoker = true) as
select i.*, t.marca_id, m.nome as marca, t.modalidade, t.emitida_em
from public.tabelas_vigentes t
join public.tabelas_preco_itens i on i.tabela_id = t.id
join public.marcas m on m.id = t.marca_id;

-- Importa uma tabela inteira de uma vez (tudo ou nada).
-- meta: {"marca":"PAM","modalidade":"CIF","emitida_em":"2026-09-01","registro":"001-002",...}
-- itens: [{"codigo":"E344605-02","descricao":"...","unidade":"M","ipi":0.0325,"preco_sem_ipi":285.16,"preco_com_ipi":294.43,...}]
create or replace function public.importar_tabela_preco(meta jsonb, itens jsonb)
returns bigint
language plpgsql security invoker set search_path = public as $$
declare
  marca smallint;
  nova bigint;
  n integer;
begin
  select id into marca from public.marcas where nome = upper(meta ->> 'marca');
  if marca is null then
    raise exception 'Fornecedor/marca desconhecido: %', meta ->> 'marca' using errcode = 'invalid_parameter_value';
  end if;
  if jsonb_typeof(itens) <> 'array' or jsonb_array_length(itens) = 0 then
    raise exception 'A tabela não tem itens.' using errcode = 'invalid_parameter_value';
  end if;
  if exists (select 1 from public.tabelas_preco
             where marca_id = marca and modalidade = (meta ->> 'modalidade')::public.modalidade_preco
               and emitida_em = (meta ->> 'emitida_em')::date and registro = coalesce(meta ->> 'registro', '')) then
    raise exception 'Esta tabela (% % de %, registro %) já foi importada.',
      meta ->> 'marca', meta ->> 'modalidade', to_char((meta ->> 'emitida_em')::date, 'DD/MM/YYYY'), coalesce(meta ->> 'registro', '-')
      using errcode = 'unique_violation';
  end if;

  -- O total vai já na criação: tabela importada não pode ser alterada (não há permissão de UPDATE).
  insert into public.tabelas_preco (marca_id, modalidade, emitida_em, registro, validade, condicao_pagamento, condicao_entrega, arquivo, itens)
  values (marca, (meta ->> 'modalidade')::public.modalidade_preco, (meta ->> 'emitida_em')::date, coalesce(meta ->> 'registro', ''),
          meta ->> 'validade', meta ->> 'condicao_pagamento', meta ->> 'condicao_entrega', meta ->> 'arquivo', jsonb_array_length(itens))
  returning id into nova;

  insert into public.tabelas_preco_itens
    (tabela_id, codigo, item_tabela, grupo, figura, descricao, usina, aplicacao, ncm, unidade, peso, icms, ipi, preco_sem_ipi, preco_com_ipi)
  select nova, x.codigo, x.item_tabela, x.grupo, x.figura, x.descricao, x.usina, nullif(x.aplicacao, ''), x.ncm, x.unidade,
         x.peso, x.icms, x.ipi, x.preco_sem_ipi, x.preco_com_ipi
  from jsonb_to_recordset(itens) as x(codigo text, item_tabela integer, grupo text, figura text, descricao text, usina text,
                                       aplicacao text, ncm text, unidade text, peso numeric, icms numeric, ipi numeric,
                                       preco_sem_ipi numeric, preco_com_ipi numeric);
  get diagnostics n = row_count;
  if n <> jsonb_array_length(itens) then
    raise exception 'Itens gravados (%) diferente do enviado (%).', n, jsonb_array_length(itens);
  end if;
  return nova;
end $$;

-- O que mudou de uma tabela para a anterior do mesmo fornecedor + modalidade.
create or replace function public.diferencas_tabela(tabela bigint)
returns table (situacao text, codigo text, descricao text, unidade text, preco_anterior numeric, preco_novo numeric, variacao numeric)
language sql stable security invoker set search_path = public as $$
  with atual as (select * from public.tabelas_preco where id = tabela),
  anterior as (
    select t.id from public.tabelas_preco t, atual a
    where t.marca_id = a.marca_id and t.modalidade = a.modalidade
      and (t.emitida_em, t.id) < (a.emitida_em, a.id)
    order by t.emitida_em desc, t.id desc limit 1
  ),
  n as (select * from public.tabelas_preco_itens where tabela_id = tabela),
  v as (select * from public.tabelas_preco_itens where tabela_id = (select id from anterior))
  select
    case when v.codigo is null then 'NOVO' when n.codigo is null then 'REMOVIDO' else 'ALTERADO' end,
    coalesce(n.codigo, v.codigo), coalesce(n.descricao, v.descricao), coalesce(n.unidade, v.unidade),
    v.preco_com_ipi, n.preco_com_ipi,
    case when v.preco_com_ipi > 0 and n.preco_com_ipi is not null then round((n.preco_com_ipi / v.preco_com_ipi - 1) * 100, 2) end
  from n full join v on v.codigo = n.codigo
  where exists (select 1 from anterior)
    and (n.codigo is null or v.codigo is null or n.preco_com_ipi <> v.preco_com_ipi)
$$;

-- Histórico de preço (com IPI) de um código, em todas as tabelas do fornecedor.
create or replace function public.historico_preco(codigo_item text, marca_nome text default 'PAM')
returns table (emitida_em date, modalidade public.modalidade_preco, preco_sem_ipi numeric, preco_com_ipi numeric, tabela_id bigint)
language sql stable security invoker set search_path = public as $$
  select t.emitida_em, t.modalidade, i.preco_sem_ipi, i.preco_com_ipi, t.id
  from public.tabelas_preco_itens i
  join public.tabelas_preco t on t.id = i.tabela_id
  join public.marcas m on m.id = t.marca_id
  where i.codigo = codigo_item and m.nome = marca_nome
  order by t.emitida_em desc, t.modalidade
$$;

-- Busca nos preços vigentes (ignora acento; várias palavras).
create or replace function public.buscar_precos(termo text, modalidade_filtro public.modalidade_preco default null)
returns setof public.precos_vigentes
language sql stable security invoker set search_path = public as $$
  select p.* from public.precos_vigentes p
  where (modalidade_filtro is null or p.modalidade = modalidade_filtro)
    and not exists (
      select 1 from unnest(string_to_array(public.normalizar(trim(coalesce(termo, ''))), ' ')) palavra
      where palavra <> '' and public.normalizar(p.codigo || ' ' || p.descricao) not like '%' || palavra || '%'
    )
  order by p.descricao, p.modalidade
$$;

revoke all on public.tabelas_preco, public.tabelas_preco_itens from anon;
revoke execute on function public.importar_tabela_preco(jsonb, jsonb) from public, anon;
revoke execute on function public.diferencas_tabela(bigint) from public, anon;
revoke execute on function public.historico_preco(text, text) from public, anon;
revoke execute on function public.buscar_precos(text, public.modalidade_preco) from public, anon;
grant execute on function public.importar_tabela_preco(jsonb, jsonb) to authenticated;
grant execute on function public.diferencas_tabela(bigint) to authenticated;
grant execute on function public.historico_preco(text, text) to authenticated;
grant execute on function public.buscar_precos(text, public.modalidade_preco) to authenticated;
grant select on public.tabelas_vigentes, public.precos_vigentes to authenticated;
