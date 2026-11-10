-- "Sua vez": o que está esperando a pessoa logada, por papel (tela Início).
-- Cada linha: tipo, título, detalhe, link, tom (alerta|perigo|marca|ok) e rótulo curto.
-- Respeita as permissões (security invoker): cada um só vê o que já podia ver.
create or replace function public.minhas_pendencias()
returns table (prioridade integer, tipo text, titulo text, detalhe text, href text, tom text, rotulo text)
language sql stable security invoker set search_path = public as $$
  with eu as (select auth.uid() id, public.papel_atual() papel, public.dia_cuiaba(now()) hoje),
  peds as (
    select p.*, (p.vendedor_id = (select id from eu)) meu
    from public.pedidos p
    where p.etapa not in ('ENTREGUE', 'CANCELADO')
  )
  -- Vendas / Gerente / Admin -----------------------------------------------------------
  select 1, 'pedido', format('Pedido %s · %s', p.numero, coalesce(p.cliente_nome, 'sem cliente')),
         format('%s %s sem definir de onde sai', count(i.id), case when count(i.id) = 1 then 'item' else 'itens' end),
         format('/pedidos/%s', p.id), 'alerta', 'Conferência'
  from peds p join public.pedido_itens i on i.pedido_id = p.id and i.situacao = 'PENDENTE'
  where (select papel from eu) in ('admin', 'gerente', 'vendas') and p.etapa in ('VENDIDO', 'CONFERENCIA')
    and (p.meu or (select papel from eu) in ('admin', 'gerente'))
  group by p.id, p.numero, p.cliente_nome
  union all
  select 0, 'pedido', format('Pedido %s · %s', p.numero, coalesce(p.cliente_nome, 'sem cliente')),
         format('Entrega prevista %s', to_char(p.prazo_entrega, 'DD/MM')), format('/pedidos/%s', p.id), 'perigo', 'Atrasado'
  from peds p
  where (select papel from eu) in ('admin', 'gerente', 'vendas') and p.prazo_entrega < (select hoje from eu)
    and p.etapa not in ('ENVIADO') and (p.meu or (select papel from eu) in ('admin', 'gerente'))
  union all
  select 2, 'pedido', format('Pedido %s · %s', p.numero, coalesce(p.cliente_nome, 'sem cliente')),
         'Pago: pronto para enviar', format('/pedidos/%s', p.id), 'ok', 'Enviar'
  from peds p
  where (select papel from eu) in ('admin', 'gerente', 'vendas') and p.etapa = 'PAGO' and p.meu
  union all
  select 3, 'orcamento', format('Orçamento %s · %s', replace(to_char(o.numero, 'FM999,999,999'), ',', '.'), coalesce(o.cliente_nome, 'sem cliente')),
         format('Enviado há %s dias, sem resposta', (select hoje from eu) - o.emitido_em), format('/orcamentos/%s', o.id), 'marca', 'Cobrar'
  from public.orcamentos o
  where (select papel from eu) in ('admin', 'gerente', 'vendas') and o.atual and o.status = 'ENVIADO'
    and o.vendedor_id = (select id from eu) and o.emitido_em <= (select hoje from eu) - 5
  -- Financeiro (e quem conduz o pedido) ----------------------------------------------------
  union all
  select 1, 'pagamento', format('Pedido %s · %s', p.numero, coalesce(p.cliente_nome, 'sem cliente')),
         format('%s de %s vencida em %s', case pg.tipo when 'PARCELA' then format('Parcela %s', pg.numero) when 'ENTRADA' then 'Entrada' else 'Pagamento' end,
                'R$ ' || translate(to_char(pg.valor, 'FM999,999,990.00'), ',.', '.,'), to_char(pg.vencimento, 'DD/MM')),
         format('/pedidos/%s', p.id), 'perigo', 'Vencida'
  from public.pedido_pagamentos pg join public.pedidos p on p.id = pg.pedido_id
  where (select papel from eu) in ('admin', 'gerente', 'financeiro') and pg.recebido_em is null
    and pg.vencimento < (select hoje from eu) and p.etapa <> 'CANCELADO'
  union all
  select 2, 'pagamento', format('Pedido %s · %s', p.numero, coalesce(p.cliente_nome, 'sem cliente')),
         'Confirmado: entrada ainda não recebida', format('/pedidos/%s', p.id), 'alerta', 'Cobrar'
  from peds p
  where (select papel from eu) in ('financeiro') and p.etapa = 'CONFIRMADO'
    and not exists (select 1 from public.pedido_pagamentos x where x.pedido_id = p.id and x.tipo in ('ENTRADA', 'A_VISTA') and x.recebido_em is not null)
  -- Estoque -----------------------------------------------------------------------------
  union all
  select 1, 'separar', format('Pedido %s · %s', p.numero, coalesce(p.cliente_nome, 'sem cliente')),
         format('%s %s reservado%s · %s', count(distinct i.id), case when count(distinct i.id) = 1 then 'item' else 'itens' end,
                case when count(distinct i.id) = 1 then '' else 's' end,
                case when p.prazo_entrega is null then 'sem data' else format('entrega %s', to_char(p.prazo_entrega, 'DD/MM')) end),
         format('/pedidos/%s', p.id), 'marca', 'Separar'
  from peds p
  join public.pedido_itens i on i.pedido_id = p.id
  join public.reservas r on r.pedido_item_id = i.id and r.status = 'ATIVA'
  where (select papel from eu) in ('estoque', 'admin', 'gerente') and p.etapa in ('PAGO')
  group by p.id, p.numero, p.cliente_nome, p.prazo_entrega
  union all
  select 2, 'conferencia', 'Conferência do dia',
         format('%s %s de hoje para conferir', n, case when n = 1 then 'lançamento' else 'lançamentos' end),
         '/estoque/dia', 'alerta', 'Conferir'
  from (select count(*) n from public.movimentos m where public.dia_cuiaba(m.ocorrido_em) = (select hoje from eu)) c
  where (select papel from eu) in ('estoque') and c.n > 0
    and not exists (select 1 from public.conferencias_dia d where d.dia = (select hoje from eu))
  union all
  select 0, 'negativo', 'Saldo negativo', format('%s %s com saldo negativo em alguma marca', n, case when n = 1 then 'produto' else 'produtos' end),
         '/estoque?filtro=NEGATIVO', 'perigo', 'Ajustar'
  from (select count(*) n from public.estoque_produtos e where e.tem_marca_negativa or e.saldo < 0) c
  where (select papel from eu) in ('estoque') and c.n > 0
  order by 1, 3
  limit 12
$$;
revoke execute on function public.minhas_pendencias() from public, anon;
grant execute on function public.minhas_pendencias() to authenticated;
