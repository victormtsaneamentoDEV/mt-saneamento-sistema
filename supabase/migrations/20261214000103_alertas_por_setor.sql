-- Alerta específico para cada setor (Victor, 14/12/2026: "num pedido saiu 3 tubos fabricados, gerar esse alerta para a
-- FÁBRICA; se saiu do estoque também, e para elas [logística]"). Cada setor recebe só a sua parte, com os itens dele;
-- vendedor, Gerente e Admin recebem o aviso geral (como antes).

-- Avisa só os papéis listados (sem vendedor/admin/gerente automáticos).
create or replace function public.notificar_papeis(ped bigint, txt text, setores public.papel[]) returns void
language sql security definer set search_path = public as $$
  insert into public.notificacoes (usuario_id, pedido_id, texto)
  select pf.id, ped, txt from public.perfis pf
  where pf.ativo and pf.id is distinct from auth.uid() and pf.papel = any(setores)
$$;
revoke execute on function public.notificar_papeis(bigint, text, public.papel[]) from public, anon, authenticated;

-- "2× CURVA …; 1× TOCO … (+3 itens)" dos itens do pedido em certas situações (só os que vêm do estoque: com produto).
create or replace function public.resumo_itens_pedido(ped bigint, situacoes public.situacao_item_pedido[], so_estoque boolean,
                                                      limite int default 6) returns text
language sql stable security definer set search_path = public as $$
  with l as (
    select format('%s× %s', trim_scale(quantidade), descricao) t, row_number() over (order by ordem, id) n, count(*) over () c
    from public.pedido_itens
    where pedido_id = ped and situacao = any(situacoes) and (not so_estoque or produto_id is not null)
  )
  select string_agg(t, '; ' order by n) filter (where n <= limite)
         || case when max(c) > limite then format(' (+%s itens)', max(c) - limite) else '' end
  from l
$$;
revoke execute on function public.resumo_itens_pedido(bigint, public.situacao_item_pedido[], boolean, int) from public, anon, authenticated;

create or replace function public.contar_itens_pedido(ped bigint, situacoes public.situacao_item_pedido[], so_estoque boolean) returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from public.pedido_itens
  where pedido_id = ped and situacao = any(situacoes) and (not so_estoque or produto_id is not null)
$$;
revoke execute on function public.contar_itens_pedido(bigint, public.situacao_item_pedido[], boolean) from public, anon, authenticated;

-- Entrega e destino para o texto ("Entrega 20/12 · Sinop-MT").
create or replace function public.entrega_do_pedido(ped bigint) returns text
language sql stable security definer set search_path = public as $$
  select concat_ws(' · ',
           case when p.prazo_entrega is not null then 'Entrega ' || to_char(p.prazo_entrega, 'DD/MM')
                when nullif(trim(o.prazo_entrega), '') is not null then 'Prazo: ' || trim(o.prazo_entrega) end,
           coalesce(nullif(trim(p.destino), ''),
                    nullif(concat_ws('-', nullif(trim(o.entrega_cidade), ''), nullif(trim(o.entrega_uf), '')), '')))
  from public.pedidos p left join public.orcamentos o on o.id = p.orcamento_id
  where p.id = ped
$$;
revoke execute on function public.entrega_do_pedido(bigint) from public, anon, authenticated;

-- Pedido novo: a parte de cada setor.
create or replace function public.avisar_setores_pedido_novo(ped bigint) returns void
language plpgsql security definer set search_path = public as $$
declare p public.pedidos; o public.orcamentos; cab text; ent text; n int; falta int;
begin
  select * into p from public.pedidos where id = ped;
  select * into o from public.orcamentos where id = p.orcamento_id;
  cab := format('Pedido nº %s – %s', p.numero, coalesce(p.cliente_nome, 'sem cliente'));
  ent := public.entrega_do_pedido(ped);
  ent := case when nullif(ent, '') is null then '' else ' ' || ent || '.' end;

  n := public.contar_itens_pedido(ped, array['FABRICAR']::public.situacao_item_pedido[], false);
  if n > 0 then
    perform public.notificar_papeis(ped, format('%s: %s para fabricar: %s.%s', cab, n,
      public.resumo_itens_pedido(ped, array['FABRICAR']::public.situacao_item_pedido[], false), ent), array['fabrica']::public.papel[]);
  end if;

  n := public.contar_itens_pedido(ped, array['ESTOQUE', 'PENDENTE']::public.situacao_item_pedido[], true);
  falta := public.contar_itens_pedido(ped, array['PENDENTE']::public.situacao_item_pedido[], true);
  if n > 0 then
    perform public.notificar_papeis(ped, format('%s: separar %s item(ns) do estoque: %s.%s%s', cab, n,
      public.resumo_itens_pedido(ped, array['ESTOQUE', 'PENDENTE']::public.situacao_item_pedido[], true),
      case when falta > 0 then format(' Faltam %s (ver compra).', falta) else '' end, ent), array['estoque']::public.papel[]);
  end if;

  perform public.notificar_papeis(ped, format('%s: R$ %s%s. Conferir.', cab,
    translate(to_char(p.total, 'FM999,999,990.00'), ',.', '.,'),
    coalesce(', pagamento ' || nullif(trim(o.condicao_pagamento), ''), '')), array['financeiro']::public.papel[]);

  perform public.notificar_papeis(ped, format('%s: vai para envio.%s Preparar a nota.', cab, ent), array['logistica']::public.papel[]);
end $$;
revoke execute on function public.avisar_setores_pedido_novo(bigint) from public, anon, authenticated;

-- Mudança de etapa: o que o setor da nova etapa tem de fazer, com os itens dele.
create or replace function public.avisar_etapa_setor(ped bigint, para public.etapa_pedido) returns void
language plpgsql security definer set search_path = public as $$
declare p public.pedidos; cab text; ent text; n int;
begin
  select * into p from public.pedidos where id = ped;
  cab := format('Pedido nº %s – %s', p.numero, coalesce(p.cliente_nome, 'sem cliente'));
  ent := public.entrega_do_pedido(ped);
  ent := case when nullif(ent, '') is null then '' else ' ' || ent || '.' end;
  if para = 'CONFERENCIA' then
    n := public.contar_itens_pedido(ped, array['ESTOQUE', 'PENDENTE', 'ENCOMENDAR']::public.situacao_item_pedido[], true);
    perform public.notificar_papeis(ped, format('%s: separar %s item(ns): %s.%s', cab, n,
      coalesce(public.resumo_itens_pedido(ped, array['ESTOQUE', 'PENDENTE', 'ENCOMENDAR']::public.situacao_item_pedido[], true), '-'), ent),
      array['estoque']::public.papel[]);
  elsif para = 'FABRICACAO' then
    n := public.contar_itens_pedido(ped, array['FABRICAR']::public.situacao_item_pedido[], false);
    perform public.notificar_papeis(ped, format('%s: fabricar agora %s item(ns): %s.%s', cab, n,
      coalesce(public.resumo_itens_pedido(ped, array['FABRICAR']::public.situacao_item_pedido[], false), '-'), ent),
      array['fabrica']::public.papel[]);
  elsif para = 'PALETIZADO' then
    perform public.notificar_papeis(ped, format('%s: itens prontos, paletizar.%s', cab, ent), array['estoque']::public.papel[]);
    perform public.notificar_papeis(ped, format('%s: em paletização. Emitir a nota e enviar.%s', cab, ent), array['logistica']::public.papel[]);
  elsif para = 'ENVIADO' then
    perform public.notificar_papeis(ped, format('%s: enviado%s%s.', cab,
      coalesce(', NF ' || nullif(trim(p.nota_fiscal), ''), ''), coalesce(', ' || nullif(trim(p.transportadora), ''), '')),
      array['financeiro']::public.papel[]);
  else
    perform public.notificar_papeis(ped, format('%s: %s. %s', cab, public.nome_etapa(para), public.tarefa_da_etapa(para)),
      public.setor_da_etapa(para));
  end if;
end $$;
revoke execute on function public.avisar_etapa_setor(bigint, public.etapa_pedido) from public, anon, authenticated;

do $$
declare d text; n int;
begin
  -- Aprovação: aviso geral só para vendedor/Gerente/Admin; cada setor recebe o seu.
  d := pg_get_functiondef('public.aprovar_orcamento(bigint)'::regprocedure);
  if position($x$case when faltas > 0 then array['financeiro', 'estoque']::public.papel[] else array['financeiro']::public.papel[] end);$x$ in d) = 0 then
    raise exception 'aprovar_orcamento mudou: revisar.';
  end if;
  d := replace(d, $x$case when faltas > 0 then array['financeiro', 'estoque']::public.papel[] else array['financeiro']::public.papel[] end);$x$,
               $x$array[]::public.papel[]);
  perform public.avisar_setores_pedido_novo(ped);$x$);
  execute d;

  -- Etapa: aviso geral para vendedor/Gerente/Admin + o específico do setor.
  d := pg_get_functiondef('public.mudar_etapa_pedido(bigint, public.etapa_pedido, text, text, text, text)'::regprocedure);
  if (length(d) - length(replace(d, '    public.setor_da_etapa(para));', ''))) / length('    public.setor_da_etapa(para));') <> 1 then
    raise exception 'mudar_etapa_pedido mudou: revisar.';
  end if;
  d := replace(d, '    public.setor_da_etapa(para));', '    array[]::public.papel[]);
  perform public.avisar_etapa_setor(ped, para);');
  execute d;
end $$;
revoke execute on function public.aprovar_orcamento(bigint) from public, anon;
