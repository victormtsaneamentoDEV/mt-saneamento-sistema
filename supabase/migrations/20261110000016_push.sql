-- Fase 6: avisos no celular (Web Push). Cada aparelho que ativa as notificações vira uma inscrição.
create table public.push_inscricoes (
  id          bigint generated always as identity primary key,
  usuario_id  uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint    text not null unique check (endpoint like 'https://%'),
  p256dh      text not null,
  auth        text not null,
  aparelho    text,
  criado_em   timestamptz not null default now()
);
alter table public.push_inscricoes enable row level security;
create policy push_minhas on public.push_inscricoes for all to authenticated
  using (usuario_id = auth.uid()) with check (usuario_id = auth.uid() and public.papel_atual() is not null);
revoke all on public.push_inscricoes from anon;

alter table public.notificacoes add column push_em timestamptz;

-- Avisos recém-criados que ainda não foram para o celular, com as inscrições de quem recebe.
-- Marca como enviados na mesma hora (dois servidores ao mesmo tempo não mandam em dobro).
-- O envio em si é feito pelo servidor do site com a chave VAPID (que fica só no servidor).
create or replace function public.pegar_pushes_pendentes()
returns table (notificacao_id bigint, pedido_id bigint, texto text, endpoint text, p256dh text, auth text)
language plpgsql security definer set search_path = public as $$
begin
  if not public.tem_papel('admin', 'gerente', 'vendas', 'estoque', 'financeiro', 'logistica') then
    raise exception 'Acesso negado.' using errcode = 'insufficient_privilege';
  end if;
  return query
  with pend as (
    update public.notificacoes n set push_em = now()
    where n.push_em is null and n.criado_em > now() - interval '15 minutes'
      and exists (select 1 from public.push_inscricoes i where i.usuario_id = n.usuario_id)
    returning n.id, n.pedido_id, n.texto, n.usuario_id
  )
  select p.id, p.pedido_id, p.texto, i.endpoint, i.p256dh, i.auth
  from pend p join public.push_inscricoes i on i.usuario_id = p.usuario_id;
end $$;

-- Inscrição que o serviço de push disse que não existe mais (aparelho trocou/desinstalou).
create or replace function public.remover_inscricao_push(ep text) returns void
language sql security definer set search_path = public as $$
  delete from public.push_inscricoes where endpoint = ep and public.papel_atual() is not null
$$;

revoke execute on function public.pegar_pushes_pendentes() from public, anon;
revoke execute on function public.remover_inscricao_push(text) from public, anon;
grant execute on function public.pegar_pushes_pendentes() to authenticated;
grant execute on function public.remover_inscricao_push(text) to authenticated;
grant select, insert, delete on public.push_inscricoes to authenticated;
