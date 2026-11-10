-- Avisos mais certeiros:
--   • vai para o vendedor do pedido, Gerente e Admin (não para todos os vendedores);
--   • Estoque (Leandro) recebe quando há reserva no pedido novo, no envio (baixa) e no cancelamento;
--   • Financeiro recebe quando o pedido é confirmado (hora de cobrar a entrada);
--   • nomes de etapa legíveis ("Conferência", "Enviado"...).

create or replace function public.nome_etapa(e public.etapa_pedido) returns text
language sql immutable set search_path = public as $$
  select case e when 'VENDIDO' then 'Vendido' when 'CONFERENCIA' then 'Conferência' when 'CONFIRMADO' then 'Confirmado'
                when 'PAGO' then 'Pago' when 'ENVIADO' then 'Enviado' when 'ENTREGUE' then 'Entregue' when 'CANCELADO' then 'Cancelado' end
$$;

create or replace function public.notificar(ped bigint, txt text, tambem_estoque boolean default false) returns void
language sql security definer set search_path = public as $$
  insert into public.notificacoes (usuario_id, pedido_id, texto)
  select pf.id, ped, txt
  from public.perfis pf, public.pedidos pd
  where pd.id = ped and pf.ativo and pf.id is distinct from auth.uid()
    and (pf.id = pd.vendedor_id
         or pf.papel in ('admin', 'gerente')
         or (tambem_estoque and pf.papel = 'estoque')
         or (pd.etapa = 'CONFIRMADO' and pf.papel = 'financeiro'))
$$;
revoke execute on function public.notificar(bigint, text, boolean) from public, anon, authenticated;

create or replace function public.aprovar_orcamento(orc bigint)
returns bigint
language plpgsql security definer set search_path = public as $$
declare
  o public.orcamentos;
  ped bigint;
  it record;
  novo_item bigint;
  reservado numeric;
  tot numeric;
  faltas integer := 0;
begin
  perform public.exigir_vendas();
  select * into o from public.orcamentos where id = orc for update;
  if not found then raise exception 'Orçamento não encontrado.' using errcode = 'no_data_found'; end if;
  if not o.atual then raise exception 'Só a versão atual pode ser aprovada.' using errcode = 'invalid_parameter_value'; end if;
  select id into ped from public.pedidos where orcamento_id = orc;
  if ped is not null then return ped; end if;
  if not exists (select 1 from public.orcamento_itens where orcamento_id = orc) then
    raise exception 'Orçamento sem itens não pode ser aprovado.' using errcode = 'invalid_parameter_value';
  end if;

  select coalesce(sum(round(preco_com_ipi * quantidade, 2)), 0) into tot from public.orcamento_itens where orcamento_id = orc;
  insert into public.pedidos (orcamento_id, vendedor_id, cliente_id, cliente_nome, total)
  values (orc, o.vendedor_id, o.cliente_id, o.cliente_nome, tot) returning id into ped;
  update public.orcamentos set status = 'APROVADO' where id = orc;  -- (o gatilho exige o pedido já criado)

  for it in select * from public.orcamento_itens where orcamento_id = orc order by ordem loop
    insert into public.pedido_itens (pedido_id, ordem, descricao, unidade, quantidade, produto_id, situacao)
    values (ped, it.ordem, it.descricao, it.unidade, it.quantidade, it.produto_id,
            case when it.origem = 'FABRICADO' then 'FABRICAR'::public.situacao_item_pedido else 'PENDENTE' end)
    returning id into novo_item;
    if it.produto_id is not null then
      reservado := public.reservar(novo_item, it.produto_id, it.quantidade);
      if reservado >= it.quantidade then
        update public.pedido_itens set situacao = 'ESTOQUE' where id = novo_item;
      else
        faltas := faltas + 1;
      end if;
    end if;
  end loop;

  insert into public.pedido_eventos (pedido_id, tipo, para, texto)
  values (ped, 'ETAPA', 'VENDIDO', format('Orçamento nº %s aprovado.%s', o.numero, case when faltas > 0 then format(' %s item(ns) sem saldo suficiente no estoque.', faltas) else '' end));
  perform public.notificar(ped,
    format('Novo pedido nº %s: %s (orçamento nº %s).%s', (select numero from public.pedidos where id = ped), coalesce(o.cliente_nome, 'sem cliente'), o.numero,
           case when exists (select 1 from public.reservas r join public.pedido_itens i on i.id = r.pedido_item_id where i.pedido_id = ped and r.status = 'ATIVA')
                then ' Itens reservados no estoque.' else '' end),
    exists (select 1 from public.reservas r join public.pedido_itens i on i.id = r.pedido_item_id where i.pedido_id = ped and r.status = 'ATIVA'));
  return ped;
end $$;

create or replace function public.mudar_etapa_pedido(ped bigint, para public.etapa_pedido, texto text default null,
                                                     nota_fiscal text default null, transportadora text default null,
                                                     codigo_rastreio text default null)
returns void
language plpgsql security definer set search_path = public as $$
#variable_conflict use_variable
declare
  p public.pedidos;
  ordem constant public.etapa_pedido[] := array['VENDIDO', 'CONFERENCIA', 'CONFIRMADO', 'PAGO', 'ENVIADO', 'ENTREGUE']::public.etapa_pedido[];
  baixados integer := 0;
begin
  perform public.exigir_vendas();
  select * into p from public.pedidos where id = ped for update;
  if not found then raise exception 'Pedido não encontrado.' using errcode = 'no_data_found'; end if;
  if p.etapa in ('ENTREGUE', 'CANCELADO') then
    raise exception 'Pedido já %.', lower(p.etapa::text) using errcode = 'invalid_parameter_value';
  end if;
  if para = p.etapa then return; end if;

  if para = 'CANCELADO' then
    if p.etapa in ('ENVIADO') then
      raise exception 'Pedido já enviado não pode ser cancelado (faça a devolução como entrada no estoque).' using errcode = 'invalid_parameter_value';
    end if;
    update public.reservas set status = 'CANCELADA'
    where status = 'ATIVA' and pedido_item_id in (select id from public.pedido_itens where pedido_id = ped);
  elsif array_position(ordem, para) > array_position(ordem, p.etapa) + 1 then
    raise exception 'Avance uma etapa de cada vez.' using errcode = 'invalid_parameter_value';
  elsif array_position(ordem, para) < array_position(ordem, p.etapa) and p.etapa in ('ENVIADO') then
    raise exception 'Pedido enviado não volta de etapa (o estoque já foi baixado).' using errcode = 'invalid_parameter_value';
  end if;

  if para = 'CONFIRMADO' and exists (select 1 from public.pedido_itens where pedido_id = ped and situacao = 'PENDENTE') then
    raise exception 'Defina de onde sai cada item (estoque, encomendar ou fabricar) antes de confirmar.' using errcode = 'check_violation';
  end if;
  if para = 'PAGO' and not exists (select 1 from public.pedido_pagamentos where pedido_id = ped and tipo in ('A_VISTA', 'ENTRADA') and recebido_em is not null) then
    raise exception 'Registre o recebimento da entrada (ou do pagamento à vista) antes de marcar como pago.' using errcode = 'check_violation';
  end if;
  if para = 'ENVIADO' then
    update public.pedidos set nota_fiscal = coalesce(nullif(trim(nota_fiscal), ''), p.nota_fiscal),
                              transportadora = coalesce(nullif(trim(transportadora), ''), p.transportadora),
                              codigo_rastreio = coalesce(nullif(trim(codigo_rastreio), ''), p.codigo_rastreio)
    where id = ped;
    baixados := public.baixar_reservas(ped);
  end if;

  update public.pedidos set etapa = para where id = ped;
  insert into public.pedido_eventos (pedido_id, tipo, de, para, texto)
  values (ped, 'ETAPA', p.etapa, para, nullif(trim(coalesce(texto, '')), ''));
  if baixados > 0 then
    insert into public.pedido_eventos (pedido_id, tipo, texto) values (ped, 'BAIXA', format('%s saída(s) lançada(s) no estoque.', baixados));
  end if;
  perform public.notificar(ped, format('Pedido nº %s (%s): %s → %s.%s', p.numero, coalesce(p.cliente_nome, 'sem cliente'),
                                       public.nome_etapa(p.etapa), public.nome_etapa(para),
                                       case when para = 'ENVIADO' and baixados > 0 then ' Estoque baixado.'
                                            when para = 'CANCELADO' then ' Reservas liberadas.' else '' end),
                           para in ('ENVIADO', 'CANCELADO'));
end $$;
