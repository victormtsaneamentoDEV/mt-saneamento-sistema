-- Desconto por item no pedido de compra (Victor, 26/11/2026: "deixar para a gente escolher o desconto por item e total").
--   compra_itens.desconto: desconto próprio do item (fração). Vazio = usa o desconto do pedido (compras.desconto).
--   mudar_desconto_item(item, desconto|null): recalcula o custo do item (custo ÷ (1 − antigo) × (1 − novo)).
--   mudar_desconto_compra(compra, desconto): desconto TOTAL — vale para todos os itens (tira o desconto próprio).
-- Pode mudar em RASCUNHO ou em pedido "a caminho" sem nada recebido. O Excel/PDF usa o desconto de cada item.
alter table public.compra_itens add column if not exists desconto numeric(10, 8)
  check (desconto is null or (desconto >= 0 and desconto < 0.6));

create or replace function public.mudar_desconto_item(item bigint, desconto numeric)
returns numeric
language plpgsql security definer set search_path = public as $function$
declare
  ci public.compra_itens;
  c public.compras;
  antigo numeric;
  novo numeric;
begin
  if not public.tem_papel('admin', 'gerente', 'vendas') then
    raise exception 'O desconto do pedido é mudado por Admin, Gerente ou Vendas.' using errcode = 'insufficient_privilege';
  end if;
  if desconto is not null and (desconto < 0 or desconto >= 0.6) then
    raise exception 'Desconto de 0 a 59,99%%.' using errcode = 'invalid_parameter_value';
  end if;
  select * into ci from public.compra_itens where id = item for update;
  if not found then raise exception 'Item não encontrado.' using errcode = 'no_data_found'; end if;
  select * into c from public.compras where id = ci.compra_id for update;
  if c.status not in ('RASCUNHO', 'PEDIDO') or ci.recebido > 0 then
    raise exception 'Pedido recebido ou cancelado não muda de desconto.' using errcode = 'invalid_parameter_value';
  end if;
  antigo := coalesce(ci.desconto, c.desconto, 0);
  novo := coalesce(mudar_desconto_item.desconto, c.desconto, 0);
  update public.compra_itens
     set desconto = mudar_desconto_item.desconto,
         custo_com_ipi = case when custo_com_ipi is null then null else round(custo_com_ipi / (1 - antigo) * (1 - novo), 4) end
   where id = item;
  return (select round(sum(quantidade * custo_com_ipi), 2) from public.compra_itens where compra_id = c.id);
end $function$;
revoke execute on function public.mudar_desconto_item(bigint, numeric) from public, anon;
grant execute on function public.mudar_desconto_item(bigint, numeric) to authenticated;

create or replace function public.mudar_desconto_compra(compra bigint, desconto numeric)
returns numeric
language plpgsql security definer set search_path = public as $function$
declare
  c public.compras;
  total numeric;
begin
  if not public.tem_papel('admin', 'gerente', 'vendas') then
    raise exception 'O desconto do pedido é mudado por Admin, Gerente ou Vendas.' using errcode = 'insufficient_privilege';
  end if;
  if desconto is null or desconto < 0 or desconto >= 0.5 then
    raise exception 'Desconto de 0 a 49,99%%.' using errcode = 'invalid_parameter_value';
  end if;
  select * into c from public.compras where id = compra for update;
  if not found then raise exception 'Compra não encontrada.' using errcode = 'no_data_found'; end if;
  if c.desconto is null then
    raise exception 'Só pedido de compra PAM tem desconto.' using errcode = 'invalid_parameter_value';
  end if;
  if c.status not in ('RASCUNHO', 'PEDIDO') or exists (select 1 from public.compra_itens i where i.compra_id = compra and i.recebido > 0) then
    raise exception 'Pedido com item já recebido (ou cancelado) não muda de desconto.' using errcode = 'invalid_parameter_value';
  end if;
  update public.compra_itens i
     set custo_com_ipi = round(i.custo_com_ipi / (1 - coalesce(i.desconto, c.desconto)) * (1 - mudar_desconto_compra.desconto), 4),
         desconto = null
   where i.compra_id = compra;
  update public.compras set desconto = mudar_desconto_compra.desconto where id = compra;
  select sum(quantidade * custo_com_ipi) into total from public.compra_itens where compra_id = compra;
  return round(total, 2);
end $function$;
revoke execute on function public.mudar_desconto_compra(bigint, numeric) from public, anon;
grant execute on function public.mudar_desconto_compra(bigint, numeric) to authenticated;

notify pgrst, 'reload schema';
