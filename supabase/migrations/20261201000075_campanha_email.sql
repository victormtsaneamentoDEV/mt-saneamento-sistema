-- E-mail semanal de apresentação da MT para os clientes (Victor, 01/12/2026: "1 vez por semana para todos,
-- apresentação da MT"; dividir os clientes entre os 4 vendedores, cada e-mail com o contato e o WhatsApp do vendedor).
-- Começa DESLIGADA: só liga depois do teste aprovado pelo Victor.

-- Quem recebe: um registro por e-mail (sem repetir). O vendedor do cliente é sempre o mesmo.
create table if not exists public.campanha_destinatarios (
  email text primary key,
  cliente_id bigint references public.clientes(id),
  razao_social text not null,
  vendedor_id uuid not null references public.perfis(id),
  token uuid not null unique default gen_random_uuid(),
  descadastrado_em timestamptz,
  ultimo_envio timestamptz,
  criado_em timestamptz not null default now()
);
create index if not exists idx_campanha_destinatarios_vendedor on public.campanha_destinatarios (vendedor_id);
create index if not exists idx_campanha_destinatarios_cliente on public.campanha_destinatarios (cliente_id);

-- Histórico de cada envio (teste ou semanal).
create table if not exists public.campanha_envios (
  id bigint generated always as identity primary key,
  tipo text not null check (tipo in ('TESTE', 'SEMANAL')),
  email text not null,
  vendedor_id uuid references public.perfis(id),
  status text not null check (status in ('ENVIADO', 'ERRO')),
  erro text,
  id_servico text,
  enviado_em timestamptz not null default now(),
  enviado_por uuid default auth.uid()
);
create index if not exists idx_campanha_envios_data on public.campanha_envios (enviado_em desc);
create index if not exists idx_campanha_envios_vendedor on public.campanha_envios (vendedor_id);
create index if not exists idx_campanha_envios_enviado_por on public.campanha_envios (enviado_por);

alter table public.campanha_destinatarios enable row level security;
alter table public.campanha_envios enable row level security;
create policy campanha_destinatarios_ler on public.campanha_destinatarios for select to authenticated
  using (public.tem_papel('admin', 'gerente'));
create policy campanha_envios_ler on public.campanha_envios for select to authenticated
  using (public.tem_papel('admin', 'gerente'));
create policy campanha_envios_inserir on public.campanha_envios for insert to authenticated
  with check (public.tem_papel('admin', 'gerente'));

-- Configuração (desligada). dia_semana: 0 = domingo … 2 = terça.
insert into public.configuracoes (chave, valor, descricao)
values ('campanha_email', '{"ativa": false, "dia_semana": 2, "hora": 9, "lote": 50}'::jsonb,
        'E-mail semanal de apresentação aos clientes (liga só depois do teste aprovado)')
on conflict (chave) do nothing;

-- Monta/atualiza a lista a partir do cadastro de clientes. Quem já está na lista mantém o vendedor e o descadastro.
-- Vendedor: o do último orçamento do cliente (se for um dos 4); senão, rodízio equilibrado entre os 4.
create or replace function public.montar_campanha_destinatarios()
returns table (vendedor text, emails bigint, clientes bigint)
language plpgsql security definer set search_path = public as $$
begin
  if not public.tem_papel('admin', 'gerente') then
    raise exception 'Só Admin ou Gerente montam a lista.' using errcode = 'insufficient_privilege';
  end if;
  with emails as (
    select c.id cliente_id, c.razao_social, lower(trim(e)) email
    from clientes c, regexp_split_to_table(coalesce(c.email, ''), '[;,/[:space:]]+') e
    where c.excluido_em is null and lower(trim(e)) ~ '^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$'
  ), unicos as (select distinct on (email) * from emails order by email, cliente_id),
  vend as (select id, row_number() over (order by nome) - 1 n, count(*) over () total
           from perfis where ativo and papel in ('admin', 'gerente', 'vendas')),
  ja as (select distinct on (cliente_id) cliente_id, vendedor_id from campanha_destinatarios d
         where exists (select 1 from vend where vend.id = d.vendedor_id) order by cliente_id, criado_em),
  ultimo_orc as (select distinct on (o.cliente_id) o.cliente_id, o.vendedor_id from orcamentos o
                 join vend v on v.id = o.vendedor_id where o.cliente_id is not null order by o.cliente_id, o.criado_em desc),
  cli as (select u.cliente_id, row_number() over (order by u.cliente_id) - 1 ordem from (select distinct cliente_id from unicos) u)
  insert into campanha_destinatarios (email, cliente_id, razao_social, vendedor_id)
  select u.email, u.cliente_id, u.razao_social,
         coalesce(ja.vendedor_id, uo.vendedor_id, (select id from vend where n = cli.ordem % (select max(total) from vend)))
  from unicos u join cli on cli.cliente_id = u.cliente_id
  left join ja on ja.cliente_id = u.cliente_id
  left join ultimo_orc uo on uo.cliente_id = u.cliente_id
  on conflict (email) do update set razao_social = excluded.razao_social, cliente_id = excluded.cliente_id;

  return query
  select p.nome, count(*), count(distinct d.cliente_id)
  from campanha_destinatarios d join perfis p on p.id = d.vendedor_id
  where d.descadastrado_em is null group by p.nome order by p.nome;
end $$;
revoke execute on function public.montar_campanha_destinatarios() from public, anon;
grant execute on function public.montar_campanha_destinatarios() to authenticated;

-- Descadastro pelo link do e-mail (sem login). Só marca o e-mail daquele token.
create or replace function public.descadastrar_campanha(t uuid)
returns text language sql security definer set search_path = public as $$
  update campanha_destinatarios set descadastrado_em = coalesce(descadastrado_em, now())
  where token = t returning email
$$;
revoke execute on function public.descadastrar_campanha(uuid) from public;
grant execute on function public.descadastrar_campanha(uuid) to anon, authenticated;
