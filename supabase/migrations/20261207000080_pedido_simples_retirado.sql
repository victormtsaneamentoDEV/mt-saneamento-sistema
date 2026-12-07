-- Pedido simplificado (Victor, 07/12/2026: "simplificar apenas para reservar os itens no estoque igual como está; depois
-- só retirar do estoque e marcar como retirado para entrar na empresa que foi feito o orçamento").
-- Caminho: Vendido → Conferência (reserva os itens) → Confirmado → Retirado (baixa o estoque: saída "Pedido nº X — cliente")
-- → Entregue. "Pago" sai do caminho (o pagamento continua na aba Pagamento, sem travar). A etapa ENVIADO passa a se
-- chamar "Retirado"; NF e transportadora ficam opcionais.

create or replace function public.nome_etapa(e public.etapa_pedido)
returns text language sql immutable set search_path = public as $$
  select case e when 'VENDIDO' then 'Vendido' when 'CONFERENCIA' then 'Conferência' when 'CONFIRMADO' then 'Confirmado'
                when 'PAGO' then 'Pago' when 'ENVIADO' then 'Retirado' when 'ENTREGUE' then 'Entregue' when 'CANCELADO' then 'Cancelado' end
$$;

create or replace function public.mudar_etapa_pedido(ped bigint, para public.etapa_pedido, texto text default null,
  nota_fiscal text default null, transportadora text default null, codigo_rastreio text default null)
returns void
language plpgsql security definer set search_path = public as $$
#variable_conflict use_variable
declare
  p public.pedidos;
  -- PAGO fica só para pedidos antigos; o caminho normal é Confirmado → Retirado (ENVIADO).
  ordem constant public.etapa_pedido[] := array['VENDIDO', 'CONFERENCIA', 'CONFIRMADO', 'ENVIADO', 'ENTREGUE']::public.etapa_pedido[];
  pos_de integer;
  pos_para integer;
  baixados integer := 0;
begin
  if not (public.tem_papel('admin', 'gerente', 'vendas')
          or (public.tem_papel('logistica') and para in ('ENVIADO', 'ENTREGUE'))) then
    raise exception 'Logística só marca o pedido como Retirado ou Entregue.' using errcode = 'insufficient_privilege';
  end if;
  select * into p from public.pedidos where id = ped for update;
  if not found then raise exception 'Pedido não encontrado.' using errcode = 'no_data_found'; end if;
  if p.etapa in ('ENTREGUE', 'CANCELADO') then
    raise exception 'Pedido já %.', lower(public.nome_etapa(p.etapa)) using errcode = 'invalid_parameter_value';
  end if;
  if para = p.etapa then return; end if;
  if para = 'PAGO' then
    raise exception 'A etapa Pago saiu do pedido: marque como Retirado (o pagamento fica na aba Pagamento).' using errcode = 'invalid_parameter_value';
  end if;

  pos_de := coalesce(array_position(ordem, p.etapa), 3);  -- pedido antigo em PAGO conta como Confirmado
  pos_para := array_position(ordem, para);
  if para = 'CANCELADO' then
    if p.etapa = 'ENVIADO' then
      raise exception 'Pedido já retirado não pode ser cancelado (faça a devolução como entrada no estoque).' using errcode = 'invalid_parameter_value';
    end if;
    update public.reservas set status = 'CANCELADA'
    where status = 'ATIVA' and pedido_item_id in (select id from public.pedido_itens where pedido_id = ped);
  elsif pos_para > pos_de + 1 then
    raise exception 'Avance uma etapa de cada vez.' using errcode = 'invalid_parameter_value';
  elsif pos_para < pos_de and p.etapa = 'ENVIADO' then
    raise exception 'Pedido retirado não volta de etapa (o estoque já foi baixado).' using errcode = 'invalid_parameter_value';
  end if;

  if para = 'CONFIRMADO' and exists (select 1 from public.pedido_itens where pedido_id = ped and situacao = 'PENDENTE') then
    raise exception 'Defina de onde sai cada item (estoque, encomendar ou fabricar) antes de confirmar.' using errcode = 'check_violation';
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
    insert into public.pedido_eventos (pedido_id, tipo, texto)
    values (ped, 'BAIXA', format('%s saída(s) lançada(s) no estoque para %s.', baixados, coalesce(p.cliente_nome, 'o cliente')));
  end if;
  perform public.notificar(ped, format('Pedido nº %s (%s): %s → %s.%s', p.numero, coalesce(p.cliente_nome, 'sem cliente'),
                                       public.nome_etapa(p.etapa), public.nome_etapa(para),
                                       case when para = 'ENVIADO' and baixados > 0 then ' Saiu do estoque.'
                                            when para = 'CANCELADO' then ' Reservas liberadas.' else '' end),
                           para in ('ENVIADO', 'CANCELADO'));
end $$;
revoke execute on function public.mudar_etapa_pedido(bigint, public.etapa_pedido, text, text, text, text) from public, anon;
grant execute on function public.mudar_etapa_pedido(bigint, public.etapa_pedido, text, text, text, text) to authenticated;
