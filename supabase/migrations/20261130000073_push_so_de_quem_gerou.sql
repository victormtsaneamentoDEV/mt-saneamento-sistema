-- Avisos no celular: cada pessoa só pega (e envia) os avisos gerados pela própria ação (revisão de 30/11/2026).
-- Antes, qualquer usuário logado podia chamar pegar_pushes_pendentes pela API e receber os avisos e as inscrições
-- de push de todos (e marcá-los como enviados). Testado com rollback: estoque → 0; quem gerou → 1.
alter table public.notificacoes add column if not exists criado_por uuid default auth.uid();

create or replace function public.pegar_pushes_pendentes()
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
      and n.criado_por = auth.uid()
      and exists (select 1 from public.push_inscricoes i where i.usuario_id = n.usuario_id)
    returning n.id, n.pedido_id, n.texto, n.usuario_id, n.url
  )
  select p.id, p.pedido_id, p.texto, i.endpoint, i.p256dh, i.auth, p.url
  from pend p join public.push_inscricoes i on i.usuario_id = p.usuario_id;
end $function$;
