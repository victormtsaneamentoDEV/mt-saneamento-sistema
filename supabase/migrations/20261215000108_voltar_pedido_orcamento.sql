-- Voltar pedido para orçamento em rascunho (Victor, 15/12/2026: "o pedido saiu pelo valor errado… voltar esse pedido
-- para orçamento em rascunho para editar e voltar ele como pedido aprovado").
-- Só antes de Enviado. Devolve ao estoque o que já saiu (flanges da aprovação e baixas da fábrica) com ENTRADA,
-- libera as reservas, apaga o pedido e o orçamento volta a RASCUNHO. Depois é só aprovar de novo (pedido novo).
create or replace function public.voltar_pedido_para_orcamento(ped bigint)
returns bigint
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  p public.pedidos;
  m record;
  g uuid := extensions.gen_random_uuid();
  devolvidos integer := 0;
begin
  perform public.exigir_vendas();
  select * into p from public.pedidos where id = ped for update;
  if not found then raise exception 'Pedido não encontrado.' using errcode = 'no_data_found'; end if;
  if not public.pode_mexer_orcamento(p.orcamento_id) then
    raise exception 'Só quem fez o orçamento (ou Gerente/Admin) pode voltar o pedido.' using errcode = 'insufficient_privilege';
  end if;
  if p.etapa in ('ENVIADO', 'ENTREGUE') then
    raise exception 'Pedido já enviado não volta para orçamento.' using errcode = 'invalid_parameter_value';
  end if;
  if exists (select 1 from public.pedido_pagamentos where pedido_id = ped) then
    raise exception 'O pedido tem pagamento lançado: tire o pagamento antes.' using errcode = 'check_violation';
  end if;
  if exists (select 1 from public.pedido_notas where pedido_id = ped) then
    raise exception 'O pedido tem nota fiscal anexada: tire a nota antes.' using errcode = 'check_violation';
  end if;

  -- Devolve ao estoque o que já saiu por este pedido (flanges na aprovação, baixas da fábrica).
  for m in
    select mv.* from public.movimentos mv
     where mv.tipo = 'SAIDA'
       and (mv.id in (select r.movimento_id from public.reservas r join public.pedido_itens i on i.id = r.pedido_item_id
                       where i.pedido_id = ped and r.status = 'BAIXADA' and r.movimento_id is not null)
            or mv.id in (select fab_mov_id from public.pedido_itens where pedido_id = ped and fab_mov_id is not null))
  loop
    insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, grupo, usuario_id)
    values (m.produto_id, m.marca_id, 'ENTRADA', m.quantidade,
            format('Pedido nº %s voltou para orçamento — devolução: %s', p.numero, m.motivo), g, auth.uid());
    devolvidos := devolvidos + 1;
  end loop;

  delete from public.pedidos where id = ped;  -- itens, reservas, eventos e avisos vão junto
  update public.orcamentos set status = 'RASCUNHO' where id = p.orcamento_id;
  return devolvidos;
end $$;

revoke execute on function public.voltar_pedido_para_orcamento(bigint) from public, anon;
grant execute on function public.voltar_pedido_para_orcamento(bigint) to authenticated;
