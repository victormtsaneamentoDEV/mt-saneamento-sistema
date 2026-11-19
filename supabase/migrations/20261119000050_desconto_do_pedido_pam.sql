-- Desconto do pedido de compra PAM escolhido na hora (Victor, 19/11/2026: "tem que apenas deixar a % para escolher e
-- ver o que vai bater" — a PAM deu 10% no pedido 032 em vez dos 9% da configuração).
--   * numerar_pedido_compra(compra, desconto): grava o desconto escolhido (sem ele, o da configuração).
--   * mudar_desconto_compra(compra, desconto): pedido já gerado e nada recebido → recalcula o custo dos itens
--     (custo × (1 − novo) ÷ (1 − antigo)) e grava o desconto; o Excel/PDF do pedido usa esse desconto.

drop function if exists public.numerar_pedido_compra(bigint);
create or replace function public.numerar_pedido_compra(compra bigint, desconto numeric default null)
returns integer
language plpgsql security definer set search_path = public as $function$
declare
  c public.compras;
  ano integer := extract(year from (now() at time zone 'America/Cuiaba'))::integer;
  cfg jsonb;
  n integer;
begin
  if not public.tem_papel('admin', 'gerente', 'vendas', 'estoque') then
    raise exception 'Seu papel não permite registrar compras.' using errcode = 'insufficient_privilege';
  end if;
  if desconto is not null and (desconto < 0 or desconto >= 0.5) then
    raise exception 'Desconto de 0 a 49,99%%.' using errcode = 'invalid_parameter_value';
  end if;
  select * into c from public.compras where id = compra for update;
  if not found then raise exception 'Compra não encontrada.' using errcode = 'no_data_found'; end if;
  if c.numero_pedido is not null then return c.numero_pedido; end if;
  perform pg_advisory_xact_lock(hashtext('pedido-compra:' || ano));
  select valor into cfg from public.configuracoes where chave = 'pedido_compra_pam';
  select greatest(coalesce(max(numero_pedido), 0), coalesce((cfg -> 'ultimo_numero' ->> ano::text)::integer, 0)) + 1 into n
    from public.compras where ano_pedido = ano;
  update public.compras
     set numero_pedido = n, ano_pedido = ano,
         desconto = coalesce(numerar_pedido_compra.desconto, (cfg ->> 'desconto')::numeric, 0.09)
   where id = compra;
  return n;
end $function$;
revoke execute on function public.numerar_pedido_compra(bigint, numeric) from public, anon;
grant execute on function public.numerar_pedido_compra(bigint, numeric) to authenticated;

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
  if c.numero_pedido is null or c.desconto is null then
    raise exception 'Só pedido de compra PAM numerado tem desconto.' using errcode = 'invalid_parameter_value';
  end if;
  if c.status <> 'PEDIDO' or exists (select 1 from public.compra_itens i where i.compra_id = compra and i.recebido > 0) then
    raise exception 'Pedido com item já recebido (ou cancelado) não muda de desconto.' using errcode = 'invalid_parameter_value';
  end if;
  update public.compra_itens i
     set custo_com_ipi = round(i.custo_com_ipi * (1 - mudar_desconto_compra.desconto) / (1 - c.desconto), 4)
   where i.compra_id = compra;
  update public.compras set desconto = mudar_desconto_compra.desconto where id = compra;
  select sum(quantidade * custo_com_ipi) into total from public.compra_itens where compra_id = compra;
  return round(total, 2);
end $function$;
revoke execute on function public.mudar_desconto_compra(bigint, numeric) from public, anon;
grant execute on function public.mudar_desconto_compra(bigint, numeric) to authenticated;

notify pgrst, 'reload schema';
