-- "O que precisa de você hoje" segue a esteira do pedido (Victor, 14/12/2026): cada setor vê o que está com ele.
-- Vendas: definir itens (Vendido). Financeiro: conferir pedidos novos. Estoque: separar (Separação) e paletizar/enviar
-- (Paletização). Fábrica: fabricar (Fabricação). Logística: enviar (Paletização).
create or replace function public.minhas_pendencias()
 returns table(prioridade integer, tipo text, titulo text, detalhe text, href text, tom text, rotulo text)
 language sql stable set search_path to 'public'
as $function$
  with eu as (select auth.uid() id, public.papel_atual() papel, public.dia_cuiaba(now()) hoje),
  peds as (
    select p.*, (p.vendedor_id = (select id from eu)) meu,
           public.dias_uteis(public.dia_cuiaba(p.etapa_desde), (select hoje from eu)) dias_etapa,
           case when p.prazo_entrega is null then 'sem data de entrega' else format('entrega %s', to_char(p.prazo_entrega, 'DD/MM')) end entrega
    from public.pedidos p
    where p.etapa not in ('ENTREGUE', 'CANCELADO')
  )
  -- Vendas / Gerente / Admin -----------------------------------------------------------
  select 1, 'pedido', format('Pedido %s · %s', p.numero, coalesce(p.cliente_nome, 'sem cliente')),
         format('%s %s sem definir de onde sai', count(i.id), case when count(i.id) = 1 then 'item' else 'itens' end),
         format('/pedidos/%s', p.id), 'alerta', 'Definir'
  from peds p join public.pedido_itens i on i.pedido_id = p.id and i.situacao = 'PENDENTE'
  where (select papel from eu) in ('admin', 'gerente', 'vendas') and p.etapa = 'VENDIDO'
    and (p.meu or (select papel from eu) in ('admin', 'gerente'))
  group by p.id, p.numero, p.cliente_nome
  union all
  select 0, 'pedido', format('Pedido %s · %s', p.numero, coalesce(p.cliente_nome, 'sem cliente')),
         format('Entrega prevista %s · em %s', to_char(p.prazo_entrega, 'DD/MM'), public.nome_etapa(p.etapa)), format('/pedidos/%s', p.id), 'perigo', 'Atrasado'
  from peds p
  where (select papel from eu) in ('admin', 'gerente', 'vendas') and p.prazo_entrega < (select hoje from eu)
    and p.etapa not in ('ENVIADO') and (p.meu or (select papel from eu) in ('admin', 'gerente'))
  union all
  select 3, 'orcamento', format('Orçamento %s · %s', replace(to_char(o.numero, 'FM999,999,999'), ',', '.'), coalesce(o.cliente_nome, 'sem cliente')),
         format('Enviado há %s dias, sem resposta', (select hoje from eu) - o.emitido_em), format('/orcamentos/%s', o.id), 'marca', 'Cobrar'
  from public.orcamentos o
  where (select papel from eu) in ('admin', 'gerente', 'vendas') and o.atual and o.status = 'ENVIADO'
    and o.vendedor_id = (select id from eu) and o.emitido_em <= (select hoje from eu) - 5
  -- Financeiro ----------------------------------------------------------------------------
  union all
  select 1, 'pagamento', format('Pedido %s · %s', p.numero, coalesce(p.cliente_nome, 'sem cliente')),
         format('%s de %s vencida em %s', case pg.tipo when 'PARCELA' then format('Parcela %s', pg.numero) when 'ENTRADA' then 'Entrada' else 'Pagamento' end,
                'R$ ' || translate(to_char(pg.valor, 'FM999,999,990.00'), ',.', '.,'), to_char(pg.vencimento, 'DD/MM')),
         format('/pedidos/%s', p.id), 'perigo', 'Vencida'
  from public.pedido_pagamentos pg join public.pedidos p on p.id = pg.pedido_id
  where (select papel from eu) in ('admin', 'gerente', 'financeiro') and pg.recebido_em is null
    and pg.vencimento < (select hoje from eu) and p.etapa <> 'CANCELADO'
  union all
  select 2, 'financeiro', format('Pedido %s · %s', p.numero, coalesce(p.cliente_nome, 'sem cliente')),
         format('Pedido novo de %s para conferir', 'R$ ' || translate(to_char(p.total, 'FM999,999,990.00'), ',.', '.,')),
         format('/pedidos/%s', p.id), 'alerta', 'Conferir'
  from peds p
  where (select papel from eu) = 'financeiro' and p.financeiro_ok_em is null
  -- Estoque -------------------------------------------------------------------------------
  union all
  select case when p.dias_etapa > 2 then 0 else 1 end, 'separar', format('Pedido %s · %s', p.numero, coalesce(p.cliente_nome, 'sem cliente')),
         format('Separar os itens · %s', p.entrega), format('/pedidos/%s', p.id), case when p.dias_etapa > 2 then 'perigo' else 'marca' end, 'Separar'
  from peds p
  where (select papel from eu) = 'estoque' and p.etapa = 'CONFERENCIA'
  union all
  select case when p.dias_etapa > 1 then 0 else 1 end, 'paletizar', format('Pedido %s · %s', p.numero, coalesce(p.cliente_nome, 'sem cliente')),
         format('Arrumar em palete e enviar%s · %s', coalesce(' para ' || nullif(trim(p.destino), ''), ''), p.entrega),
         format('/pedidos/%s', p.id), case when p.dias_etapa > 1 then 'perigo' else 'marca' end,
         case when (select papel from eu) = 'logistica' then 'Enviar' else 'Paletizar' end
  from peds p
  where (select papel from eu) in ('estoque', 'logistica') and p.etapa in ('PALETIZADO', 'CONFIRMADO', 'PAGO')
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
  -- Fábrica -------------------------------------------------------------------------------
  union all
  select case when p.dias_etapa > 5 then 0 else 1 end, 'fabricar', format('Pedido %s · %s', p.numero, coalesce(p.cliente_nome, 'sem cliente')),
         format('%s %s para fabricar · %s', count(i.id), case when count(i.id) = 1 then 'item' else 'itens' end, p.entrega),
         format('/pedidos/%s', p.id), case when p.dias_etapa > 5 then 'perigo' else 'marca' end, 'Fabricar'
  from peds p join public.pedido_itens i on i.pedido_id = p.id and i.situacao = 'FABRICAR'
  where (select papel from eu) = 'fabrica' and p.etapa = 'FABRICACAO'
  group by p.id, p.numero, p.cliente_nome, p.entrega, p.dias_etapa
  order by 1, 3
  limit 12
$function$;
