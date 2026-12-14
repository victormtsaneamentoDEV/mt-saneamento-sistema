-- Tela da Fábrica (Victor, 14/12/2026: "faz a tela da fabrica pro taigner").
-- Cada item FABRICAR do pedido ganha situação na fábrica (A fazer → Fazendo → Pronto).
-- "Pronto" pode dar baixa do tubo base em metros; "Desfazer" estorna a baixa.
-- Quando todos os itens FABRICAR ficam prontos e o pedido está em Fabricação, passa para Paletização.

alter table public.pedido_itens
  add column if not exists fab_status text check (fab_status in ('FAZENDO','PRONTO')),
  add column if not exists fab_inicio timestamptz,
  add column if not exists fab_pronto timestamptz,
  add column if not exists fab_por uuid references auth.users(id),
  add column if not exists fab_mov_id uuid references public.movimentos(id);

create or replace function public.fabrica_item(item bigint, acao text, tubo uuid default null,
  marca smallint default null, metros numeric default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  it public.pedido_itens;
  ped public.pedidos;
  mov uuid;
  m public.movimentos;
begin
  if not public.tem_papel('admin','gerente','fabrica') then
    raise exception 'Só a Fábrica, Gerente ou Admin.';
  end if;
  select * into it from public.pedido_itens where id = item for update;
  if not found or it.situacao <> 'FABRICAR' then raise exception 'Item não é de fabricar.'; end if;
  select * into ped from public.pedidos where id = it.pedido_id;
  if ped.etapa in ('CANCELADO','ENVIADO','ENTREGUE') then raise exception 'Pedido já saiu ou foi cancelado.'; end if;

  if acao = 'COMECAR' then
    update public.pedido_itens set fab_status = 'FAZENDO', fab_inicio = now(), fab_por = auth.uid() where id = item;
  elsif acao = 'PRONTO' then
    if it.fab_status = 'PRONTO' then return; end if;
    if tubo is not null and coalesce(metros, 0) > 0 then
      if marca is null then raise exception 'Escolha a marca do tubo.'; end if;
      insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, documento, usuario_id)
      values (tubo, marca, 'SAIDA', metros,
        format('Fábrica — Pedido nº %s — item %s', ped.numero, it.ordem), format('PEDIDO %s', ped.numero), auth.uid())
      returning id into mov;
    end if;
    update public.pedido_itens set fab_status = 'PRONTO', fab_pronto = now(), fab_por = auth.uid(),
      fab_inicio = coalesce(fab_inicio, now()), fab_mov_id = mov where id = item;
    if ped.etapa = 'FABRICACAO' and not exists (
      select 1 from public.pedido_itens where pedido_id = ped.id and situacao = 'FABRICAR'
        and coalesce(fab_status, '') <> 'PRONTO') then
      perform public.mudar_etapa_pedido(ped.id, 'PALETIZADO', 'Fábrica terminou os itens.');
    end if;
  elsif acao = 'DESFAZER' then
    if it.fab_mov_id is not null then
      select * into m from public.movimentos where id = it.fab_mov_id;
      insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, documento, usuario_id)
      values (m.produto_id, m.marca_id, 'ENTRADA', m.quantidade,
        format('Estorno fábrica — Pedido nº %s — item %s', ped.numero, it.ordem), m.documento, auth.uid());
    end if;
    update public.pedido_itens set
      fab_status = case when it.fab_status = 'PRONTO' then 'FAZENDO' end,
      fab_pronto = null, fab_mov_id = null,
      fab_inicio = case when it.fab_status = 'PRONTO' then fab_inicio end
    where id = item;
  else
    raise exception 'Ação inválida.';
  end if;
end $$;
revoke execute on function public.fabrica_item(bigint, text, uuid, smallint, numeric) from public, anon;
grant execute on function public.fabrica_item(bigint, text, uuid, smallint, numeric) to authenticated;
