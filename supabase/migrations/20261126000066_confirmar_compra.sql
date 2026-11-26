-- (continuação da 65: o valor novo do enum só pode ser usado depois do commit dela)
create or replace function public.confirmar_compra(compra bigint)
returns integer
language plpgsql security definer set search_path = public as $function$
declare
  c public.compras;
begin
  if not public.tem_papel('admin', 'gerente', 'vendas') then
    raise exception 'O pedido é confirmado por Admin, Gerente ou Vendas.' using errcode = 'insufficient_privilege';
  end if;
  select * into c from public.compras where id = compra for update;
  if not found then raise exception 'Compra não encontrada.' using errcode = 'no_data_found'; end if;
  if c.status <> 'RASCUNHO' then raise exception 'Esta compra não é rascunho.' using errcode = 'invalid_parameter_value'; end if;
  update public.compras set status = 'PEDIDO' where id = compra;
  if upper(c.fornecedor) = 'PAM' then
    return public.numerar_pedido_compra(compra, c.desconto);
  end if;
  return null;
end $function$;
revoke execute on function public.confirmar_compra(bigint) from public, anon;
grant execute on function public.confirmar_compra(bigint) to authenticated;

-- Cancelar também vale para rascunho.
create or replace function public.cancelar_compra(compra bigint)
returns void
language plpgsql security invoker set search_path = public as $$
begin
  if not public.tem_papel('admin', 'gerente', 'vendas', 'estoque') then
    raise exception 'Seu papel não permite cancelar compras.' using errcode = 'insufficient_privilege';
  end if;
  update public.compras set status = 'CANCELADA', cancelada_em = now()
   where id = compra and status in ('RASCUNHO', 'PEDIDO', 'PARCIAL');
  if not found then raise exception 'Esta compra já foi recebida ou cancelada.' using errcode = 'invalid_parameter_value'; end if;
end $$;

notify pgrst, 'reload schema';
