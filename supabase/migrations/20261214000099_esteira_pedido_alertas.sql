-- Esteira do pedido por setor + alertas (Victor, 14/12/2026).
-- Vendido (Vendas confere os itens) → Separação (Estoque) → Fabricação (Fábrica, só se tem item FABRICAR)
-- → Paletização (Estoque) → Enviado (destino, NF; itens saem do estoque) → Entregue.
-- O Financeiro NÃO trava: recebe o alerta no pedido novo e marca "Financeiro conferiu".
-- Cada passagem avisa o próximo setor (+ vendedor, Admin e Gerente). Pedido parado além do prazo da etapa
-- (configuracoes.prazos_pedido, em dias úteis) e entrega chegando sem estar pronto geram alerta 1 vez.

alter table public.pedidos
  add column if not exists etapa_desde timestamptz not null default now(),
  add column if not exists financeiro_ok_em timestamptz,
  add column if not exists financeiro_ok_por uuid references auth.users(id),
  add column if not exists destino text;
update public.pedidos set etapa_desde = coalesce(atualizado_em, criado_em);

insert into public.configuracoes (chave, valor)
values ('prazos_pedido', '{"financeiro": 1, "separacao": 2, "fabricacao": 5, "paletizacao": 1, "aviso_entrega": 3}'::jsonb)
on conflict (chave) do nothing;

-- Alertas já mandados (não repete o mesmo aviso).
create table if not exists public.pedido_alertas (
  pedido_id bigint not null references public.pedidos(id) on delete cascade,
  chave text not null,
  enviado_em timestamptz not null default now(),
  primary key (pedido_id, chave)
);
alter table public.pedido_alertas enable row level security;
revoke all on public.pedido_alertas from anon, authenticated;

create or replace function public.nome_etapa(e public.etapa_pedido) returns text
language sql immutable set search_path = public as $$
  select case e when 'VENDIDO' then 'Vendido' when 'CONFERENCIA' then 'Separação' when 'FABRICACAO' then 'Fabricação'
                when 'PALETIZADO' then 'Paletização' when 'CONFIRMADO' then 'Confirmado' when 'PAGO' then 'Pago'
                when 'ENVIADO' then 'Enviado' when 'ENTREGUE' then 'Entregue' when 'CANCELADO' then 'Cancelado' end
$$;

create or replace function public.dias_uteis(de date, ate date) returns integer
language sql immutable set search_path = public as $$
  select count(*)::integer from generate_series(de + 1, ate, interval '1 day') d where extract(isodow from d) < 6
$$;

-- Aviso para o vendedor do pedido, Admin, Gerente e os setores pedidos.
create or replace function public.notificar_setor(ped bigint, txt text, setores public.papel[]) returns void
language sql security definer set search_path = public as $$
  insert into public.notificacoes (usuario_id, pedido_id, texto)
  select pf.id, ped, txt
  from public.perfis pf, public.pedidos pd
  where pd.id = ped and pf.ativo and pf.id is distinct from auth.uid()
    and (pf.id = pd.vendedor_id or pf.papel in ('admin', 'gerente') or pf.papel = any(setores))
$$;
revoke execute on function public.notificar_setor(bigint, text, public.papel[]) from public, anon, authenticated;

-- Quem cuida de cada etapa e o que fazer.
create or replace function public.setor_da_etapa(e public.etapa_pedido) returns public.papel[]
language sql immutable set search_path = public as $$
  select case e when 'CONFERENCIA' then array['estoque']::public.papel[]
                when 'FABRICACAO' then array['fabrica']::public.papel[]
                when 'PALETIZADO' then array['estoque', 'logistica']::public.papel[]
                when 'ENVIADO' then array['financeiro', 'logistica']::public.papel[]
                when 'ENTREGUE' then array['financeiro']::public.papel[]
                when 'CANCELADO' then array['estoque', 'fabrica', 'financeiro']::public.papel[]
                else array[]::public.papel[] end
$$;

create or replace function public.tarefa_da_etapa(e public.etapa_pedido) returns text
language sql immutable set search_path = public as $$
  select case e when 'VENDIDO' then 'Vendas: definir de onde sai cada item.'
                when 'CONFERENCIA' then 'Estoque: separar os itens.'
                when 'FABRICACAO' then 'Fábrica: fabricar os itens.'
                when 'PALETIZADO' then 'Estoque: arrumar em palete e enviar.'
                when 'ENVIADO' then 'Saiu para entrega.'
                when 'ENTREGUE' then 'Pedido concluído.'
                when 'CANCELADO' then 'Reservas liberadas.'
                else '' end
$$;

create or replace function public.mudar_etapa_pedido(ped bigint, para public.etapa_pedido, texto text default null,
                                                     nota_fiscal text default null, transportadora text default null,
                                                     codigo_rastreio text default null)
returns void
language plpgsql security definer set search_path = public as $$
#variable_conflict use_variable
declare
  p public.pedidos;
  ordem constant public.etapa_pedido[] := array['VENDIDO', 'CONFERENCIA', 'FABRICACAO', 'PALETIZADO', 'ENVIADO', 'ENTREGUE']::public.etapa_pedido[];
  pos_de integer;
  pos_para integer;
  tem_fabricar boolean;
  conduz boolean := public.tem_papel('admin', 'gerente', 'vendas');
  baixados integer := 0;
begin
  select * into p from public.pedidos where id = ped for update;
  if not found then raise exception 'Pedido não encontrado.' using errcode = 'no_data_found'; end if;
  if p.etapa in ('ENTREGUE', 'CANCELADO') then
    raise exception 'Pedido já %.', lower(public.nome_etapa(p.etapa)) using errcode = 'invalid_parameter_value';
  end if;
  if para = p.etapa then return; end if;
  if para in ('PAGO', 'CONFIRMADO') then
    raise exception 'Essa etapa saiu do pedido (o pagamento fica na aba Pagamento).' using errcode = 'invalid_parameter_value';
  end if;

  -- Cada setor avança a própria etapa; Vendas/Gerente/Admin conduzem tudo.
  if not (conduz
          or (p.etapa = 'CONFERENCIA' and para in ('FABRICACAO', 'PALETIZADO') and public.tem_papel('estoque'))
          or (p.etapa = 'FABRICACAO' and para = 'PALETIZADO' and public.tem_papel('fabrica', 'estoque'))
          or (p.etapa in ('PALETIZADO', 'CONFIRMADO', 'PAGO') and para = 'ENVIADO' and public.tem_papel('estoque', 'logistica'))
          or (p.etapa = 'ENVIADO' and para = 'ENTREGUE' and public.tem_papel('estoque', 'logistica'))) then
    raise exception 'Seu setor não avança o pedido desta etapa.' using errcode = 'insufficient_privilege';
  end if;

  select exists (select 1 from public.pedido_itens where pedido_id = ped and situacao = 'FABRICAR') into tem_fabricar;
  pos_de := coalesce(array_position(ordem, p.etapa), 3);  -- Confirmado/Pago (pedidos antigos) = depois da separação
  pos_para := array_position(ordem, para);

  if para = 'CANCELADO' then
    if p.etapa = 'ENVIADO' then
      raise exception 'Pedido já enviado não pode ser cancelado (faça a devolução como entrada no estoque).' using errcode = 'invalid_parameter_value';
    end if;
    update public.reservas set status = 'CANCELADA'
    where status = 'ATIVA' and pedido_item_id in (select id from public.pedido_itens where pedido_id = ped);
  elsif pos_para > pos_de then
    if para = 'FABRICACAO' and not tem_fabricar then
      raise exception 'Este pedido não tem item para fabricar: avance para Paletização.' using errcode = 'invalid_parameter_value';
    end if;
    if pos_para > pos_de + 1 and not (p.etapa = 'CONFERENCIA' and para = 'PALETIZADO' and not tem_fabricar) then
      raise exception 'Avance uma etapa de cada vez.' using errcode = 'invalid_parameter_value';
    end if;
  else
    if p.etapa = 'ENVIADO' then
      raise exception 'Pedido enviado não volta de etapa (o estoque já foi baixado).' using errcode = 'invalid_parameter_value';
    end if;
    if not conduz then
      raise exception 'Só Vendas, Gerente ou Admin voltam o pedido de etapa.' using errcode = 'insufficient_privilege';
    end if;
  end if;

  if p.etapa = 'VENDIDO' and para = 'CONFERENCIA'
     and exists (select 1 from public.pedido_itens where pedido_id = ped and situacao = 'PENDENTE') then
    raise exception 'Defina de onde sai cada item (estoque, encomendar ou fabricar) antes de mandar para a separação.' using errcode = 'check_violation';
  end if;
  if para = 'ENVIADO' then
    update public.pedidos set nota_fiscal = coalesce(nullif(trim(nota_fiscal), ''), p.nota_fiscal),
                              transportadora = coalesce(nullif(trim(transportadora), ''), p.transportadora),
                              codigo_rastreio = coalesce(nullif(trim(codigo_rastreio), ''), p.codigo_rastreio)
    where id = ped;
    baixados := public.baixar_reservas(ped);
  end if;

  update public.pedidos set etapa = para, etapa_desde = now() where id = ped;
  insert into public.pedido_eventos (pedido_id, tipo, de, para, texto)
  values (ped, 'ETAPA', p.etapa, para, nullif(trim(coalesce(texto, '')), ''));
  if baixados > 0 then
    insert into public.pedido_eventos (pedido_id, tipo, texto)
    values (ped, 'BAIXA', format('%s saída(s) lançada(s) no estoque para %s.', baixados, coalesce(p.cliente_nome, 'o cliente')));
  end if;
  perform public.notificar_setor(ped,
    format('Pedido nº %s (%s): %s → %s. %s%s', p.numero, coalesce(p.cliente_nome, 'sem cliente'),
           public.nome_etapa(p.etapa), public.nome_etapa(para), public.tarefa_da_etapa(para),
           case when para = 'ENVIADO' and nullif(trim(coalesce(p.destino, '')), '') is not null then format(' Destino: %s.', p.destino) else '' end),
    public.setor_da_etapa(para));
end $$;
revoke execute on function public.mudar_etapa_pedido(bigint, public.etapa_pedido, text, text, text, text) from public, anon;
grant execute on function public.mudar_etapa_pedido(bigint, public.etapa_pedido, text, text, text, text) to authenticated;

-- Destino da entrega (onde os itens vão).
create or replace function public.definir_destino_pedido(ped bigint, novo text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.tem_papel('admin', 'gerente', 'vendas', 'estoque', 'logistica') then
    raise exception 'Seu setor não altera o destino.' using errcode = 'insufficient_privilege';
  end if;
  update public.pedidos set destino = nullif(trim(coalesce(novo, '')), '') where id = ped;
end $$;
revoke execute on function public.definir_destino_pedido(bigint, text) from public, anon;
grant execute on function public.definir_destino_pedido(bigint, text) to authenticated;

-- Financeiro conferiu (não trava o pedido; avisa o vendedor).
create or replace function public.financeiro_conferir_pedido(ped bigint, texto text default null) returns void
language plpgsql security definer set search_path = public as $$
declare p public.pedidos;
begin
  if not public.tem_papel('admin', 'gerente', 'financeiro') then
    raise exception 'Só o Financeiro (ou Gerente/Admin) marca a conferência.' using errcode = 'insufficient_privilege';
  end if;
  select * into p from public.pedidos where id = ped for update;
  if not found then raise exception 'Pedido não encontrado.' using errcode = 'no_data_found'; end if;
  if p.financeiro_ok_em is not null then return; end if;
  update public.pedidos set financeiro_ok_em = now(), financeiro_ok_por = auth.uid() where id = ped;
  insert into public.pedido_eventos (pedido_id, tipo, texto, usuario_id)
  values (ped, 'COMENTARIO', 'Financeiro conferiu o pedido.' || coalesce(' ' || nullif(trim(texto), ''), ''), auth.uid());
  perform public.notificar_setor(ped, format('Pedido nº %s (%s): financeiro conferiu.%s', p.numero, coalesce(p.cliente_nome, 'sem cliente'),
                                             coalesce(' ' || nullif(trim(texto), ''), '')), array[]::public.papel[]);
end $$;
revoke execute on function public.financeiro_conferir_pedido(bigint, text) from public, anon;
grant execute on function public.financeiro_conferir_pedido(bigint, text) to authenticated;

-- Aprovação: o aviso do pedido novo vai também para o Financeiro (conferir) e o Estoque (o que falta comprar).
do $$
declare def text;
begin
  def := pg_get_functiondef('public.aprovar_orcamento(bigint)'::regprocedure);
  if position('perform public.notificar(ped,' in def) = 0 then raise exception 'aprovar_orcamento mudou: revisar.'; end if;
  def := regexp_replace(def, 'perform public\.notificar\(ped,.*return ped;',
    $r$perform public.notificar_setor(ped,
    format('Novo pedido nº %s: %s (orçamento nº %s), R$ %s. Financeiro: conferir. Vendas: definir de onde sai cada item.%s',
           ped_num, coalesce(o.cliente_nome, 'sem cliente'), o.numero, translate(to_char(tot, 'FM999,999,990.00'), ',.', '.,'),
           case when faltas > 0 then format(' %s item(ns) sem saldo no estoque (ver compra).', faltas) else '' end),
    case when faltas > 0 then array['financeiro', 'estoque']::public.papel[] else array['financeiro']::public.papel[] end);
  return ped;$r$);
  execute def;
end $$;

-- Alertas de atraso e de entrega chegando (roda 1×/dia pela rotina da Vercel com a chave de serviço).
create or replace function public.avisar_pedidos_atrasados() returns integer
language plpgsql security definer set search_path = public as $$
declare
  cfg jsonb := coalesce((select valor from public.configuracoes where chave = 'prazos_pedido'), '{}'::jsonb);
  hoje date := public.dia_cuiaba(now());
  r record;
  n integer := 0;
  prazo integer;
  chave text;
  parado integer;
begin
  for r in select * from public.pedidos where etapa not in ('ENTREGUE', 'CANCELADO') loop
    -- Financeiro ainda não conferiu.
    if r.financeiro_ok_em is null then
      parado := public.dias_uteis(public.dia_cuiaba(r.criado_em), hoje);
      prazo := coalesce((cfg->>'financeiro')::integer, 1);
      if parado > prazo then
        chave := 'financeiro';
        insert into public.pedido_alertas (pedido_id, chave) values (r.id, chave) on conflict do nothing;
        if found then
          perform public.notificar_setor(r.id, format('Atraso: pedido nº %s (%s) há %s dias úteis sem conferência do financeiro.',
                                                      r.numero, coalesce(r.cliente_nome, 'sem cliente'), parado), array['financeiro']::public.papel[]);
          n := n + 1;
        end if;
      end if;
    end if;
    -- Parado na etapa.
    prazo := case r.etapa when 'CONFERENCIA' then coalesce((cfg->>'separacao')::integer, 2)
                          when 'FABRICACAO' then coalesce((cfg->>'fabricacao')::integer, 5)
                          when 'PALETIZADO' then coalesce((cfg->>'paletizacao')::integer, 1) end;
    if prazo is not null then
      parado := public.dias_uteis(public.dia_cuiaba(r.etapa_desde), hoje);
      if parado > prazo then
        chave := format('etapa:%s:%s', r.etapa, public.dia_cuiaba(r.etapa_desde));
        insert into public.pedido_alertas (pedido_id, chave) values (r.id, chave) on conflict do nothing;
        if found then
          perform public.notificar_setor(r.id, format('Atraso: pedido nº %s (%s) há %s dias úteis em %s (prazo %s). %s',
                                                      r.numero, coalesce(r.cliente_nome, 'sem cliente'), parado, public.nome_etapa(r.etapa),
                                                      prazo, public.tarefa_da_etapa(r.etapa)), public.setor_da_etapa(r.etapa));
          n := n + 1;
        end if;
      end if;
    end if;
    -- Entrega chegando e o pedido ainda não está em paletização/enviado.
    if r.prazo_entrega is not null and r.etapa in ('VENDIDO', 'CONFERENCIA', 'FABRICACAO', 'CONFIRMADO', 'PAGO')
       and r.prazo_entrega - hoje <= coalesce((cfg->>'aviso_entrega')::integer, 3) then
      chave := format('entrega:%s', r.prazo_entrega);
      insert into public.pedido_alertas (pedido_id, chave) values (r.id, chave) on conflict do nothing;
      if found then
        perform public.notificar_setor(r.id, format('Entrega %s: pedido nº %s (%s) ainda em %s. %s',
                                                    case when r.prazo_entrega < hoje then 'atrasada (' || to_char(r.prazo_entrega, 'DD/MM') || ')'
                                                         else 'em ' || to_char(r.prazo_entrega, 'DD/MM') end,
                                                    r.numero, coalesce(r.cliente_nome, 'sem cliente'), public.nome_etapa(r.etapa),
                                                    public.tarefa_da_etapa(r.etapa)),
                                       public.setor_da_etapa(r.etapa) || array['estoque']::public.papel[]);
        n := n + 1;
      end if;
    end if;
  end loop;
  return n;
end $$;
revoke execute on function public.avisar_pedidos_atrasados() from public, anon, authenticated;
grant execute on function public.avisar_pedidos_atrasados() to service_role;

-- Pushes dos avisos gerados pela rotina (sem usuário).
create or replace function public.pegar_pushes_robo()
 returns table(notificacao_id bigint, pedido_id bigint, texto text, endpoint text, p256dh text, auth text, url text)
 language sql security definer set search_path to 'public'
as $$
  with pend as (
    update public.notificacoes n set push_em = now()
    where n.push_em is null and n.criado_em > now() - interval '15 minutes' and n.criado_por is null
      and exists (select 1 from public.push_inscricoes i where i.usuario_id = n.usuario_id)
    returning n.id, n.pedido_id, n.texto, n.usuario_id, n.url
  )
  select p.id, p.pedido_id, p.texto, i.endpoint, i.p256dh, i.auth, p.url
  from pend p join public.push_inscricoes i on i.usuario_id = p.usuario_id
$$;
revoke execute on function public.pegar_pushes_robo() from public, anon, authenticated;
grant execute on function public.pegar_pushes_robo() to service_role;

-- Fábrica também recebe push dos avisos que gera.
create or replace function public.pegar_pushes_pendentes()
 returns table(notificacao_id bigint, pedido_id bigint, texto text, endpoint text, p256dh text, auth text, url text)
 language plpgsql security definer set search_path to 'public'
as $function$
begin
  if not public.tem_papel('admin', 'gerente', 'vendas', 'estoque', 'fabrica', 'financeiro', 'logistica') then
    raise exception 'Acesso negado.' using errcode = 'insufficient_privilege';
  end if;
  return query
  with pend as (
    update public.notificacoes n set push_em = now()
    where n.push_em is null and n.criado_em > now() - interval '15 minutes'
      and n.criado_por = auth.uid()
      and exists (select 1 from public.push_inscricoes i where i.usuario_id = n.usuario_id)
    returning n.id, n.pedido_id, n.texto, n.usuario_id, n.url
  )
  select p.id, p.pedido_id, p.texto, i.endpoint, i.p256dh, i.auth, p.url
  from pend p join public.push_inscricoes i on i.usuario_id = p.usuario_id;
end $function$;
