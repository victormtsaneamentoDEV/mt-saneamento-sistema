-- Alerta de licitações (Victor, 17/11/2026: "vamos começar com alerta de licitações").
-- Uma tarefa agendada no GitHub (.github/workflows/licitacoes.yml) baixa do PNCP (Portal Nacional de Contratações
-- Públicas) os editais publicados (pregão, dispensa, concorrência), filtra os de ferro fundido / saneamento pelo objeto
-- e pelos itens (scripts/licitacoes/coletar.py) e grava aqui com registrar_licitacoes(). Admin, Gerente e Vendas veem
-- em "Licitações" e recebem um aviso quando chegam novas.

create table if not exists public.licitacoes (
  id bigint generated always as identity primary key,
  numero_controle text not null unique,          -- numeroControlePNCP
  cnpj text not null,
  ano integer not null,
  sequencial integer not null,
  orgao text,
  unidade text,
  municipio text,
  uf text,
  modalidade text,
  objeto text not null,
  informacao text,
  valor_estimado numeric,
  abertura timestamptz,
  encerramento timestamptz,
  publicado_em timestamptz,
  link_origem text,
  srp boolean,
  motivo text not null,                          -- 'OBJETO' (o objeto já fala do nosso produto) ou 'ITENS'
  palavras text[] not null default '{}',
  itens jsonb not null default '[]'::jsonb,      -- itens que bateram: [{numero, descricao, quantidade, unidade, valor}]
  total_itens integer,
  status text not null default 'NOVA' check (status in ('NOVA', 'INTERESSE', 'DESCARTADA')),
  status_por uuid references public.perfis (id),
  status_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists licitacoes_encerramento on public.licitacoes (encerramento);
create index if not exists licitacoes_status on public.licitacoes (status);

alter table public.licitacoes enable row level security;
drop policy if exists licitacoes_ver on public.licitacoes;
create policy licitacoes_ver on public.licitacoes for select to authenticated
  using (public.tem_papel('admin', 'gerente', 'vendas'));
revoke all on public.licitacoes from anon;
grant select on public.licitacoes to authenticated;

-- Marcar "Tenho interesse" / "Descartar" / voltar para "Nova".
create or replace function public.marcar_licitacao(lic bigint, novo text)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.tem_papel('admin', 'gerente', 'vendas') then
    raise exception 'Só Admin, Gerente e Vendas.' using errcode = 'insufficient_privilege';
  end if;
  if novo not in ('NOVA', 'INTERESSE', 'DESCARTADA') then
    raise exception 'Situação inválida.' using errcode = 'invalid_parameter_value';
  end if;
  update public.licitacoes set status = novo, status_por = auth.uid(), status_em = now(), atualizado_em = now() where id = lic;
  if not found then raise exception 'Licitação não encontrada.' using errcode = 'no_data_found'; end if;
end $$;
revoke execute on function public.marcar_licitacao(bigint, text) from public, anon;
grant execute on function public.marcar_licitacao(bigint, text) to authenticated;

-- Aviso com link (o aviso de licitação abre a tela de licitações, não um pedido).
alter table public.notificacoes add column if not exists url text;

drop function if exists public.pegar_pushes_pendentes();
create function public.pegar_pushes_pendentes()
 returns table(notificacao_id bigint, pedido_id bigint, texto text, endpoint text, p256dh text, auth text, url text)
 language plpgsql security definer set search_path to 'public'
as $function$
begin
  if not public.tem_papel('admin', 'gerente', 'vendas', 'estoque', 'financeiro', 'logistica') then
    raise exception 'Acesso negado.' using errcode = 'insufficient_privilege';
  end if;
  return query
  with pend as (
    update public.notificacoes n set push_em = now()
    where n.push_em is null and n.criado_em > now() - interval '15 minutes'
      and exists (select 1 from public.push_inscricoes i where i.usuario_id = n.usuario_id)
    returning n.id, n.pedido_id, n.texto, n.usuario_id, n.url
  )
  select p.id, p.pedido_id, p.texto, i.endpoint, i.p256dh, i.auth, p.url
  from pend p join public.push_inscricoes i on i.usuario_id = p.usuario_id;
end $function$;
revoke execute on function public.pegar_pushes_pendentes() from public, anon;
grant execute on function public.pegar_pushes_pendentes() to authenticated, service_role;

-- Gravação pela coleta (só o dono do banco: a tarefa do GitHub entra com a URL do banco). Devolve quantas são novas.
create or replace function public.registrar_licitacoes(lote jsonb)
returns integer
language plpgsql security definer set search_path = public as $$
declare
  novas integer;
  exemplo text;
begin
  with dados as (
    select * from jsonb_to_recordset(lote) as x(
      numero_controle text, cnpj text, ano integer, sequencial integer, orgao text, unidade text, municipio text, uf text,
      modalidade text, objeto text, informacao text, valor_estimado numeric, abertura timestamptz, encerramento timestamptz,
      publicado_em timestamptz, link_origem text, srp boolean, motivo text, palavras text[], itens jsonb, total_itens integer)
  ), ins as (
    insert into public.licitacoes (numero_controle, cnpj, ano, sequencial, orgao, unidade, municipio, uf, modalidade, objeto,
                                   informacao, valor_estimado, abertura, encerramento, publicado_em, link_origem, srp, motivo,
                                   palavras, itens, total_itens)
    select numero_controle, cnpj, ano, sequencial, orgao, unidade, municipio, uf, modalidade, objeto, informacao, valor_estimado,
           abertura, encerramento, publicado_em, link_origem, srp, motivo, coalesce(palavras, '{}'), coalesce(itens, '[]'), total_itens
      from dados
    on conflict (numero_controle) do update
      set encerramento = excluded.encerramento, abertura = excluded.abertura, valor_estimado = excluded.valor_estimado,
          itens = excluded.itens, palavras = excluded.palavras, total_itens = excluded.total_itens, atualizado_em = now()
    returning (xmax = 0) as nova, objeto, municipio, uf
  )
  select count(*) filter (where nova),
         (select format('%s (%s/%s)', left(objeto, 90), municipio, uf) from ins where nova limit 1)
    into novas, exemplo from ins;

  if novas > 0 then
    insert into public.notificacoes (usuario_id, texto, url)
    select pf.id,
           case when novas = 1 then format('Licitação nova: %s', exemplo)
                else format('%s licitações novas de ferro fundido/saneamento. Ex.: %s', novas, exemplo) end,
           '/licitacoes'
      from public.perfis pf where pf.ativo and pf.papel in ('admin', 'gerente', 'vendas');
  end if;
  return novas;
end $$;
revoke execute on function public.registrar_licitacoes(jsonb) from public, anon, authenticated;

notify pgrst, 'reload schema';
