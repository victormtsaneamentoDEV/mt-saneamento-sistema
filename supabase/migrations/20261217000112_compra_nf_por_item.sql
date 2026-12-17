-- Compras: cada item pode entrar com a sua NF, e o mesmo item em várias NFs no mesmo lançamento (Victor, 17/12/2026:
-- "colocar mais de uma NF de um item específico… pois tem várias"). itens = [{item_id, quantidade, nota?}];
-- sem nota no item vale a NF geral. Tudo numa transação só.
CREATE OR REPLACE FUNCTION public.receber_compra(compra bigint, itens jsonb, nota text)
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare
  c public.compras;
  it jsonb;
  ci public.compra_itens;
  q numeric;
  nf text;
  lote uuid := extensions.gen_random_uuid();
  n integer := 0;
begin
  if not public.tem_papel('admin', 'gerente', 'estoque') then
    raise exception 'Só Admin, Gerente ou Estoque lançam a entrada da compra.' using errcode = 'insufficient_privilege';
  end if;
  select * into c from public.compras where id = compra for update;
  if not found then raise exception 'Compra não encontrada.' using errcode = 'no_data_found'; end if;
  if c.status not in ('PEDIDO', 'PARCIAL') then
    raise exception 'Esta compra já foi recebida ou cancelada.' using errcode = 'invalid_parameter_value';
  end if;
  for it in select value from jsonb_array_elements(itens) loop
    q := (it ->> 'quantidade')::numeric;
    continue when q is null or q = 0;
    nf := coalesce(nullif(trim(it ->> 'nota'), ''), nullif(trim(nota), ''));
    if nf is null then
      raise exception 'Informe a nota fiscal.' using errcode = 'invalid_parameter_value';
    end if;
    select * into ci from public.compra_itens where id = (it ->> 'item_id')::bigint and compra_id = compra for update;
    if not found then raise exception 'Item não é desta compra.' using errcode = 'invalid_parameter_value'; end if;
    if q < 0 or ci.recebido + q > ci.quantidade then
      raise exception 'Quantidade maior que o que falta chegar (item %).', ci.ordem using errcode = 'check_violation';
    end if;
    insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, documento, grupo)
    values (ci.produto_id, ci.marca_id, 'ENTRADA', q, format('Compra nº %s — %s', c.id, c.fornecedor), nf, lote);
    update public.compra_itens set recebido = recebido + q where id = ci.id;
    n := n + 1;
  end loop;
  if n = 0 then raise exception 'Nenhuma quantidade para receber.' using errcode = 'invalid_parameter_value'; end if;
  update public.compras
     set status = case when exists (select 1 from public.compra_itens where compra_id = compra and recebido < quantidade)
                       then 'PARCIAL'::public.status_compra else 'RECEBIDA'::public.status_compra end,
         recebida_em = case when exists (select 1 from public.compra_itens where compra_id = compra and recebido < quantidade)
                            then recebida_em else now() end
   where id = compra;
  return n;
end $function$;
