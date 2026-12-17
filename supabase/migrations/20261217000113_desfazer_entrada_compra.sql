-- Desfazer a entrada de uma NF da compra (Victor, 17/12/2026: "se colocar errado consegue apagar e colocar de novo?").
-- Estoque só muda por movimento: lança AJUSTE_SAIDA "Estorno — Compra nº X — NF" com a mesma quantidade, devolve o
-- "recebido" do item e a compra volta a A caminho/Parcial. Depois é só anexar a nota certa.
create or replace function public.desfazer_entrada_compra(compra bigint, nota text)
returns integer
language plpgsql
set search_path to 'public'
as $$
declare
  c public.compras;
  m record;
  n integer := 0;
begin
  if not public.tem_papel('admin', 'gerente', 'estoque') then
    raise exception 'Só Admin, Gerente ou Estoque desfazem a entrada da compra.' using errcode = 'insufficient_privilege';
  end if;
  select * into c from public.compras where id = compra for update;
  if not found then raise exception 'Compra não encontrada.' using errcode = 'no_data_found'; end if;
  if c.status = 'CANCELADA' then raise exception 'Compra cancelada.' using errcode = 'invalid_parameter_value'; end if;
  -- Saldo líquido da NF nesta compra (entradas − estornos), para poder lançar de novo e desfazer de novo.
  for m in
    select produto_id, marca_id,
           sum(case when tipo = 'ENTRADA' then quantidade else -quantidade end) q
      from public.movimentos
     where documento = nota
       and (motivo like format('Compra nº %s — %%', c.id) or motivo like format('Estorno — Compra nº %s — %%', c.id))
     group by produto_id, marca_id
    having sum(case when tipo = 'ENTRADA' then quantidade else -quantidade end) > 0
  loop
    insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, documento)
    values (m.produto_id, m.marca_id, 'AJUSTE_SAIDA', m.q, format('Estorno — Compra nº %s — %s (entrada desfeita)', c.id, c.fornecedor), nota);
    update public.compra_itens ci set recebido = greatest(0, recebido - m.q)
     where ci.id = (select id from public.compra_itens where compra_id = c.id and produto_id = m.produto_id and marca_id = m.marca_id
                    order by recebido desc limit 1);
    n := n + 1;
  end loop;
  if n = 0 then raise exception 'Nenhuma entrada com a % nesta compra.', nota using errcode = 'invalid_parameter_value'; end if;
  update public.compras
     set status = case when not exists (select 1 from public.compra_itens where compra_id = c.id and recebido > 0)
                       then 'PEDIDO'::public.status_compra else 'PARCIAL'::public.status_compra end,
         recebida_em = null
   where id = c.id;
  return n;
end $$;
revoke execute on function public.desfazer_entrada_compra(bigint, text) from public, anon;
