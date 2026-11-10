-- =============================================================================
-- Fase 4 — Pedidos. Os VENDEDORES conduzem todas as etapas; o ESTOQUE (Leandro) só cuida do estoque.
-- Ligação com o estoque, automática:
--   * aprovar o orçamento cria o pedido e RESERVA os itens que saem do estoque;
--   * marcar ENVIADO dá BAIXA (saída) das reservas, com motivo "Pedido nº X" — aparece na conferência do dia.
-- Etapas: VENDIDO → CONFERENCIA → CONFIRMADO → PAGO → ENVIADO → ENTREGUE (ou CANCELADO).
-- =============================================================================

create type public.etapa_pedido as enum ('VENDIDO', 'CONFERENCIA', 'CONFIRMADO', 'PAGO', 'ENVIADO', 'ENTREGUE', 'CANCELADO');
create type public.situacao_item_pedido as enum ('PENDENTE', 'ESTOQUE', 'ENCOMENDAR', 'FABRICAR');

create sequence public.pedidos_numero_seq;

create table public.pedidos (
  id              bigint generated always as identity primary key,
  numero          integer not null unique default nextval('public.pedidos_numero_seq'),
  orcamento_id    bigint not null unique references public.orcamentos (id),
  vendedor_id     uuid not null references auth.users (id),
  cliente_id      bigint references public.clientes (id),
  cliente_nome    text,
  etapa           public.etapa_pedido not null default 'VENDIDO',
  prazo_entrega   date,
  nota_fiscal     text,
  transportadora  text,
  codigo_rastreio text,
  total           numeric(14, 2) not null default 0,
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now()
);
alter sequence public.pedidos_numero_seq owned by public.pedidos.numero;
create index pedidos_etapa_idx on public.pedidos (etapa, atualizado_em desc);

create table public.pedido_itens (
  id              bigint generated always as identity primary key,
  pedido_id       bigint not null references public.pedidos (id) on delete cascade,
  ordem           integer not null,
  descricao       text not null,
  unidade         text not null,
  quantidade      numeric(14, 3) not null check (quantidade > 0),
  produto_id      uuid references public.produtos (id),
  situacao        public.situacao_item_pedido not null default 'PENDENTE'
);
create index pedido_itens_pedido_idx on public.pedido_itens (pedido_id, ordem);

create type public.status_reserva as enum ('ATIVA', 'BAIXADA', 'CANCELADA');
create table public.reservas (
  id              bigint generated always as identity primary key,
  pedido_item_id  bigint not null references public.pedido_itens (id) on delete cascade,
  produto_id      uuid not null references public.produtos (id),
  marca_id        smallint not null references public.marcas (id),
  quantidade      numeric(14, 3) not null check (quantidade > 0),
  status          public.status_reserva not null default 'ATIVA',
  movimento_id    uuid references public.movimentos (id),
  criado_por      uuid default auth.uid() references auth.users (id),
  criado_em       timestamptz not null default now()
);
create index reservas_ativas_idx on public.reservas (produto_id, marca_id) where status = 'ATIVA';

create table public.pedido_eventos (
  id         bigint generated always as identity primary key,
  pedido_id  bigint not null references public.pedidos (id) on delete cascade,
  tipo       text not null check (tipo in ('ETAPA', 'COMENTARIO', 'RESERVA', 'BAIXA', 'PAGAMENTO')),
  de         public.etapa_pedido,
  para       public.etapa_pedido,
  texto      text,
  usuario_id uuid default auth.uid() references auth.users (id),
  criado_em  timestamptz not null default now()
);
create index pedido_eventos_idx on public.pedido_eventos (pedido_id, criado_em);

create table public.pedido_pagamentos (
  id          bigint generated always as identity primary key,
  pedido_id   bigint not null references public.pedidos (id) on delete cascade,
  tipo        text not null check (tipo in ('A_VISTA', 'ENTRADA', 'PARCELA')),
  numero      integer,
  valor       numeric(14, 2) not null check (valor > 0),
  vencimento  date,
  recebido_em date,
  observacao  text,
  criado_por  uuid default auth.uid() references auth.users (id),
  criado_em   timestamptz not null default now()
);

create table public.notificacoes (
  id         bigint generated always as identity primary key,
  usuario_id uuid not null references auth.users (id) on delete cascade,
  pedido_id  bigint references public.pedidos (id) on delete cascade,
  texto      text not null,
  lida_em    timestamptz,
  criado_em  timestamptz not null default now()
);
create index notificacoes_usuario_idx on public.notificacoes (usuario_id, criado_em desc) where lida_em is null;

create trigger trg_pedidos_atualizado before update on public.pedidos for each row execute function public.tocar_atualizado_em();
create trigger trg_audit_pedidos after insert or update or delete on public.pedidos for each row execute function public.auditar();
create trigger trg_audit_pedido_itens after insert or update or delete on public.pedido_itens for each row execute function public.auditar();
create trigger trg_audit_reservas after insert or update or delete on public.reservas for each row execute function public.auditar();
create trigger trg_audit_pagamentos after insert or update or delete on public.pedido_pagamentos for each row execute function public.auditar();

-- Disponível por produto + marca = saldo − reservas ativas.
create view public.disponibilidade with (security_invoker = true) as
select s.produto_id, s.marca_id, m.nome as marca, s.saldo,
       coalesce(r.reservado, 0) as reservado, s.saldo - coalesce(r.reservado, 0) as disponivel
from public.saldos_marca s
join public.marcas m on m.id = s.marca_id
left join (
  select produto_id, marca_id, sum(quantidade) as reservado from public.reservas where status = 'ATIVA' group by 1, 2
) r on r.produto_id = s.produto_id and r.marca_id = s.marca_id;

-- RLS: todos os usuários ativos leem (o Leandro vê o que está reservado/saindo); escrita só pelas funções abaixo,
-- exceto comentários e pagamentos.
alter table public.pedidos enable row level security;
alter table public.pedido_itens enable row level security;
alter table public.reservas enable row level security;
alter table public.pedido_eventos enable row level security;
alter table public.pedido_pagamentos enable row level security;
alter table public.notificacoes enable row level security;

create policy pedidos_ler on public.pedidos for select to authenticated using (public.papel_atual() is not null);
create policy pedido_itens_ler on public.pedido_itens for select to authenticated using (public.papel_atual() is not null);
create policy reservas_ler on public.reservas for select to authenticated using (public.papel_atual() is not null);
create policy eventos_ler on public.pedido_eventos for select to authenticated using (public.papel_atual() is not null);
create policy eventos_comentar on public.pedido_eventos for insert to authenticated
  with check (public.papel_atual() is not null and tipo = 'COMENTARIO' and usuario_id = auth.uid());
create policy pagamentos_ler on public.pedido_pagamentos for select to authenticated
  using (public.tem_papel('admin', 'gerente', 'vendas', 'financeiro', 'leitura'));
create policy pagamentos_escrever on public.pedido_pagamentos for all to authenticated
  using (public.tem_papel('admin', 'gerente', 'vendas', 'financeiro'))
  with check (public.tem_papel('admin', 'gerente', 'vendas', 'financeiro'));
create policy notificacoes_minhas on public.notificacoes for select to authenticated using (usuario_id = auth.uid());
create policy notificacoes_marcar on public.notificacoes for update to authenticated
  using (usuario_id = auth.uid()) with check (usuario_id = auth.uid());

-- ---------------------------------------------------------------------------------------------------------
-- Funções (SECURITY DEFINER com conferência de papel: quem conduz o pedido é Vendas/Gerente/Admin).
-- ---------------------------------------------------------------------------------------------------------

create or replace function public.exigir_vendas() returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.tem_papel('admin', 'gerente', 'vendas') then
    raise exception 'Só Vendas, Gerente ou Admin conduzem pedidos.' using errcode = 'insufficient_privilege';
  end if;
end $$;

-- Avisa todos os usuários ativos de vendas/gerente/admin (menos quem fez) e o Leandro quando mexe no estoque.
create or replace function public.notificar(ped bigint, txt text, tambem_estoque boolean default false) returns void
language sql security definer set search_path = public as $$
  insert into public.notificacoes (usuario_id, pedido_id, texto)
  select p.id, ped, txt from public.perfis p
  where p.ativo and p.id is distinct from auth.uid()
    and (p.papel in ('admin', 'gerente', 'vendas') or (tambem_estoque and p.papel = 'estoque'))
$$;

/** Reserva até `quantidade` de um produto, começando pela marca com mais disponível (ou a marca indicada). */
create or replace function public.reservar(item bigint, produto uuid, quantidade numeric, marca smallint default null)
returns numeric
language plpgsql security definer set search_path = public as $$
#variable_conflict use_variable
declare
  falta numeric := quantidade;
  d record;
  pega numeric;
  ped bigint;
begin
  perform public.exigir_vendas();
  select pedido_id into ped from public.pedido_itens where id = item;
  for d in
    select * from public.disponibilidade
    where produto_id = produto and disponivel > 0 and (marca is null or marca_id = marca)
    order by (marca_id = marca) desc nulls last, disponivel desc
  loop
    exit when falta <= 0;
    pega := least(falta, d.disponivel);
    insert into public.reservas (pedido_item_id, produto_id, marca_id, quantidade) values (item, produto, d.marca_id, pega);
    falta := falta - pega;
  end loop;
  return quantidade - falta; -- quanto conseguiu reservar
end $$;

/** Aprovar orçamento: status APROVADO, cria o pedido (uma vez) e reserva o que vem do estoque. */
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
  perform public.notificar(ped, format('Novo pedido: %s (orçamento nº %s).', coalesce(o.cliente_nome, 'sem cliente'), o.numero));
  return ped;
end $$;

/** Conferência: define de onde sai cada item (ESTOQUE reserva; ENCOMENDAR/FABRICAR libera reservas). */
create or replace function public.definir_item_pedido(item bigint, nova public.situacao_item_pedido, produto uuid default null, marca smallint default null)
returns numeric
language plpgsql security definer set search_path = public as $$
#variable_conflict use_variable
declare
  i public.pedido_itens;
  p public.pedidos;
  ja numeric;
  reservado numeric := 0;
begin
  perform public.exigir_vendas();
  select * into i from public.pedido_itens where id = item;
  select * into p from public.pedidos where id = i.pedido_id;
  if p.etapa not in ('VENDIDO', 'CONFERENCIA') then
    raise exception 'Itens só mudam até a conferência.' using errcode = 'invalid_parameter_value';
  end if;
  update public.reservas set status = 'CANCELADA' where pedido_item_id = item and status = 'ATIVA';
  if nova = 'ESTOQUE' then
    if coalesce(produto, i.produto_id) is null then
      raise exception 'Escolha o produto do estoque.' using errcode = 'invalid_parameter_value';
    end if;
    reservado := public.reservar(item, coalesce(produto, i.produto_id), i.quantidade, marca);
    if reservado < i.quantidade then
      update public.reservas set status = 'CANCELADA' where pedido_item_id = item and status = 'ATIVA';
      raise exception 'Saldo disponível insuficiente: só há % de % para reservar. Marque como ENCOMENDAR ou escolha outra marca.',
        reservado, i.quantidade using errcode = 'check_violation';
    end if;
    update public.pedido_itens set situacao = 'ESTOQUE', produto_id = coalesce(produto, i.produto_id) where id = item;
  else
    update public.pedido_itens set situacao = nova where id = item;
  end if;
  if p.etapa = 'VENDIDO' then
    update public.pedidos set etapa = 'CONFERENCIA' where id = p.id;
    insert into public.pedido_eventos (pedido_id, tipo, de, para, texto) values (p.id, 'ETAPA', 'VENDIDO', 'CONFERENCIA', 'Conferência iniciada.');
  end if;
  insert into public.pedido_eventos (pedido_id, tipo, texto)
  values (p.id, 'RESERVA', format('%s → %s%s', i.descricao, nova, case when nova = 'ESTOQUE' then format(' (reservado %s %s)', reservado, i.unidade) else '' end));
  return reservado;
end $$;

/** Baixa as reservas ativas do pedido (saída do estoque), com motivo "Pedido nº X". */
create or replace function public.baixar_reservas(ped bigint)
returns integer
language plpgsql security definer set search_path = public as $$
declare
  p public.pedidos;
  r record;
  mov uuid;
  g uuid := extensions.gen_random_uuid();
  n integer := 0;
begin
  select * into p from public.pedidos where id = ped;
  for r in select rs.* from public.reservas rs join public.pedido_itens i on i.id = rs.pedido_item_id
           where i.pedido_id = ped and rs.status = 'ATIVA' loop
    insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, documento, grupo, usuario_id)
    values (r.produto_id, r.marca_id, 'SAIDA', r.quantidade,
            format('Pedido nº %s — %s', p.numero, coalesce(p.cliente_nome, 'sem cliente')), p.nota_fiscal, g, auth.uid())
    returning id into mov;
    update public.reservas set status = 'BAIXADA', movimento_id = mov where id = r.id;
    n := n + 1;
  end loop;
  return n;
end $$;

/** Avança (ou volta) a etapa do pedido, com as regras de cada etapa. */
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
  perform public.notificar(ped, format('Pedido nº %s (%s): %s → %s.', p.numero, coalesce(p.cliente_nome, 'sem cliente'), p.etapa, para),
                           para in ('ENVIADO', 'CANCELADO'));
end $$;

/** Prazo e dados de envio podem ser atualizados a qualquer momento (sem mudar etapa). */
create or replace function public.atualizar_dados_pedido(ped bigint, prazo date, nota_fiscal text, transportadora text, codigo_rastreio text)
returns void
language plpgsql security definer set search_path = public as $$
#variable_conflict use_variable
begin
  perform public.exigir_vendas();
  update public.pedidos set prazo_entrega = prazo, nota_fiscal = nullif(trim(nota_fiscal), ''),
         transportadora = nullif(trim(transportadora), ''), codigo_rastreio = nullif(trim(codigo_rastreio), '')
  where id = ped;
end $$;

-- APROVADO só com pedido criado (ou seja, só via aprovar_orcamento). Pedido aprovado não volta para outro status
-- enquanto o pedido existir (cancelar é pelo pedido).
create or replace function public.validar_status_orcamento() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'APROVADO' and old.status <> 'APROVADO' and not exists (select 1 from public.pedidos where orcamento_id = new.id) then
    raise exception 'Use "Aprovado (vendeu)" para aprovar: cria o pedido e reserva o estoque.' using errcode = 'check_violation';
  end if;
  if old.status = 'APROVADO' and new.status <> 'APROVADO' and exists (select 1 from public.pedidos where orcamento_id = new.id) then
    raise exception 'Orçamento aprovado tem pedido; para desfazer, cancele o pedido.' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger trg_orcamentos_status before update of status on public.orcamentos
  for each row execute function public.validar_status_orcamento();

revoke all on public.pedidos, public.pedido_itens, public.reservas, public.pedido_eventos, public.pedido_pagamentos, public.notificacoes from anon;
grant select on public.disponibilidade to authenticated;
do $$
declare f text;
begin
  foreach f in array array[
    'exigir_vendas()', 'notificar(bigint, text, boolean)', 'reservar(bigint, uuid, numeric, smallint)', 'aprovar_orcamento(bigint)',
    'definir_item_pedido(bigint, public.situacao_item_pedido, uuid, smallint)', 'baixar_reservas(bigint)',
    'mudar_etapa_pedido(bigint, public.etapa_pedido, text, text, text, text)', 'atualizar_dados_pedido(bigint, date, text, text, text)',
    'validar_status_orcamento()'
  ] loop
    execute format('revoke execute on function public.%s from public, anon', f);
  end loop;
end $$;
grant execute on function public.aprovar_orcamento(bigint) to authenticated;
grant execute on function public.definir_item_pedido(bigint, public.situacao_item_pedido, uuid, smallint) to authenticated;
grant execute on function public.mudar_etapa_pedido(bigint, public.etapa_pedido, text, text, text, text) to authenticated;
grant execute on function public.atualizar_dados_pedido(bigint, date, text, text, text) to authenticated;
-- Funções internas (reservar, baixar, notificar) não são chamáveis direto pela API.
revoke execute on function public.reservar(bigint, uuid, numeric, smallint) from authenticated;
revoke execute on function public.baixar_reservas(bigint) from authenticated;
revoke execute on function public.notificar(bigint, text, boolean) from authenticated;
