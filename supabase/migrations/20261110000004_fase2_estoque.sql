-- =============================================================================
-- Fase 2 — Estoque: lançamentos (um ou em lote), transferência entre marcas,
-- conferência do dia ("abrir e fechar caixa") e inventário (contagem física).
-- Todas as funções de escrita são SECURITY INVOKER: as permissões (RLS) valem.
-- =============================================================================

-- Liga movimentos do mesmo lote / transferência / inventário.
alter table public.movimentos add column grupo uuid;
create index movimentos_grupo_idx on public.movimentos (grupo) where grupo is not null;

-- 1) Produto em UN não aceita quantidade fracionada (só M e MM).
create or replace function public.validar_quantidade_unidade() returns trigger
language plpgsql set search_path = '' as $$
declare
  u text;
begin
  select unidade into u from public.produtos where id = new.produto_id;
  if u is null then
    raise exception 'Produto não encontrado.' using errcode = 'foreign_key_violation';
  end if;
  if u = 'UN' and new.quantidade <> trunc(new.quantidade) then
    raise exception 'Produto em UN não aceita quantidade fracionada (%).', new.quantidade using errcode = 'check_violation';
  end if;
  return new;
end $$;

create trigger trg_movimentos_quantidade before insert on public.movimentos
  for each row execute function public.validar_quantidade_unidade();

-- 2) Lançar um ou vários itens de uma vez (tudo ou nada).
--    itens: [{"produto_id": "...", "marca_id": 1, "quantidade": 10, "motivo": "opcional"}]
create or replace function public.lancar_movimentos(
  itens jsonb,
  tipo public.tipo_movimento,
  motivo text default null,
  documento text default null,
  observacoes text default null
) returns setof uuid
language plpgsql security invoker set search_path = public as $$
declare
  item jsonb;
  novo uuid;
  lote uuid := case when jsonb_array_length(itens) > 1 then extensions.gen_random_uuid() end;
begin
  if tipo not in ('ENTRADA', 'SAIDA', 'AJUSTE_ENTRADA', 'AJUSTE_SAIDA') then
    raise exception 'Tipo de lançamento não permitido: %', tipo using errcode = 'invalid_parameter_value';
  end if;
  if jsonb_typeof(itens) <> 'array' or jsonb_array_length(itens) = 0 then
    raise exception 'Nenhum item para lançar.' using errcode = 'invalid_parameter_value';
  end if;
  for item in select value from jsonb_array_elements(itens) loop
    insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, documento, observacoes, grupo)
    values (
      (item ->> 'produto_id')::uuid,
      (item ->> 'marca_id')::smallint,
      tipo,
      (item ->> 'quantidade')::numeric,
      coalesce(nullif(trim(item ->> 'motivo'), ''), nullif(trim(motivo), '')),
      nullif(trim(documento), ''),
      nullif(trim(observacoes), ''),
      lote
    )
    returning id into novo;
    return next novo;
  end loop;
end $$;

-- 3) Transferência entre marcas (sai de uma, entra na outra; o total não muda).
create or replace function public.transferir_entre_marcas(
  produto uuid,
  marca_origem smallint,
  marca_destino smallint,
  quantidade numeric,
  motivo text
) returns uuid
language plpgsql security invoker set search_path = public as $$
declare
  g uuid := extensions.gen_random_uuid();
begin
  if marca_origem = marca_destino then
    raise exception 'Escolha marcas diferentes para transferir.' using errcode = 'invalid_parameter_value';
  end if;
  if nullif(trim(motivo), '') is null then
    raise exception 'Informe o motivo da transferência.' using errcode = 'invalid_parameter_value';
  end if;
  insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, grupo)
  values (produto, marca_origem, 'TRANSF_SAIDA', quantidade, trim(motivo), g),
         (produto, marca_destino, 'TRANSF_ENTRADA', quantidade, trim(motivo), g);
  return g;
end $$;

-- Auditoria: identificador também para tabelas cuja chave não é "id" nem "chave" (ex.: conferencias_dia.dia).
create or replace function public.auditar() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  reg jsonb := to_jsonb(coalesce(new, old));
begin
  insert into public.auditoria (tabela, registro_id, acao, antes, depois, usuario_id)
  values (
    tg_table_name,
    coalesce(reg ->> 'id', reg ->> 'chave', reg ->> 'dia', md5(reg::text)),
    tg_op,
    case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end,
    case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end,
    auth.uid()
  );
  return coalesce(new, old);
end $$;
revoke execute on function public.auditar() from public, anon, authenticated;

-- 4) Conferência do dia ("abrir e fechar caixa").
create table public.conferencias_dia (
  dia                 date primary key,
  conferido_por       uuid not null default auth.uid() references auth.users (id),
  conferido_em        timestamptz not null default now(),
  observacoes         text,
  movimentos          integer not null,
  ultimo_movimento_em timestamptz
);
alter table public.conferencias_dia enable row level security;
create policy conferencias_ler on public.conferencias_dia for select to authenticated using (public.papel_atual() is not null);
create policy conferencias_inserir on public.conferencias_dia for insert to authenticated
  with check (public.tem_papel('admin', 'gerente', 'estoque') and conferido_por = auth.uid());
create policy conferencias_alterar on public.conferencias_dia for update to authenticated
  using (public.tem_papel('admin', 'gerente', 'estoque'))
  with check (public.tem_papel('admin', 'gerente', 'estoque') and conferido_por = auth.uid());
create trigger trg_audit_conferencias after insert or update or delete on public.conferencias_dia
  for each row execute function public.auditar();

-- Data do movimento no fuso de Cuiabá.
create or replace function public.dia_cuiaba(t timestamptz) returns date
language sql immutable set search_path = '' as $$
  select (t at time zone 'America/Cuiaba')::date
$$;
create index movimentos_dia_idx on public.movimentos (public.dia_cuiaba(ocorrido_em));

-- Movimentos de um dia, com produto e o NOME de quem lançou (o estoque inicial da importação fica de fora).
create or replace function public.movimentos_do_dia(dia date)
returns table (
  id uuid, ocorrido_em timestamptz, tipo public.tipo_movimento, quantidade numeric, marca text,
  codigo text, descricao text, unidade text, motivo text, documento text, autor text, grupo uuid
)
language plpgsql stable security definer set search_path = public as $$
begin
  if public.papel_atual() is null then
    raise exception 'Acesso negado' using errcode = 'insufficient_privilege';
  end if;
  return query
    select m.id, m.ocorrido_em, m.tipo, m.quantidade, ma.nome, p.codigo, p.descricao, p.unidade,
           m.motivo, m.documento, coalesce(pf.nome, m.responsavel_legado, 'Importação'), m.grupo
    from public.movimentos m
    join public.marcas ma on ma.id = m.marca_id
    join public.produtos p on p.id = m.produto_id
    left join public.perfis pf on pf.id = m.usuario_id
    where public.dia_cuiaba(m.ocorrido_em) = dia
      and m.tipo <> 'INICIAL'
    order by m.ocorrido_em, m.criado_em;
end $$;

-- Confere (fecha) o dia: guarda quantos movimentos havia na hora da conferência.
create or replace function public.conferir_dia(dia date, observacoes text default null)
returns public.conferencias_dia
language plpgsql security invoker set search_path = public as $$
#variable_conflict use_column
declare
  total integer;
  ultimo timestamptz;
  r public.conferencias_dia;
begin
  select count(*), max(m.ocorrido_em) into total, ultimo
  from public.movimentos m
  where public.dia_cuiaba(m.ocorrido_em) = conferir_dia.dia and m.tipo <> 'INICIAL';

  insert into public.conferencias_dia (dia, conferido_por, conferido_em, observacoes, movimentos, ultimo_movimento_em)
  values (conferir_dia.dia, auth.uid(), now(), nullif(trim(conferir_dia.observacoes), ''), total, ultimo)
  on conflict (dia) do update set
    conferido_por = auth.uid(), conferido_em = now(),
    observacoes = excluded.observacoes, movimentos = excluded.movimentos, ultimo_movimento_em = excluded.ultimo_movimento_em
  returning * into r;
  return r;
end $$;

-- 5) Inventário (contagem física por marca).
create type public.status_inventario as enum ('ABERTO', 'FINALIZADO', 'CANCELADO');

create table public.inventarios (
  id             bigint generated always as identity primary key,
  titulo         text not null check (length(trim(titulo)) > 0),
  categoria_id   integer references public.categorias (id),
  status         public.status_inventario not null default 'ABERTO',
  observacoes    text,
  criado_por     uuid default auth.uid() references auth.users (id),
  criado_em      timestamptz not null default now(),
  finalizado_por uuid references auth.users (id),
  finalizado_em  timestamptz
);

create table public.inventario_contagens (
  inventario_id bigint not null references public.inventarios (id),
  produto_id    uuid not null references public.produtos (id),
  marca_id      smallint not null references public.marcas (id),
  quantidade    numeric(14, 3) not null check (quantidade >= 0),
  contado_por   uuid default auth.uid() references auth.users (id),
  contado_em    timestamptz not null default now(),
  primary key (inventario_id, produto_id, marca_id)
);

create trigger trg_contagens_quantidade before insert or update on public.inventario_contagens
  for each row execute function public.validar_quantidade_unidade();

-- Contagem só pode mudar enquanto o inventário está ABERTO.
create or replace function public.inventario_aberto(inv bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.inventarios where id = inv and status = 'ABERTO')
$$;
revoke execute on function public.inventario_aberto(bigint) from public, anon;
grant execute on function public.inventario_aberto(bigint) to authenticated;

alter table public.inventarios enable row level security;
alter table public.inventario_contagens enable row level security;

create policy inventarios_ler on public.inventarios for select to authenticated using (public.papel_atual() is not null);
create policy inventarios_criar on public.inventarios for insert to authenticated
  with check (public.tem_papel('admin', 'gerente', 'estoque') and criado_por = auth.uid() and status = 'ABERTO');
create policy inventarios_alterar on public.inventarios for update to authenticated
  using (public.tem_papel('admin', 'gerente', 'estoque') and status = 'ABERTO')
  with check (public.tem_papel('admin', 'gerente', 'estoque'));

create policy contagens_ler on public.inventario_contagens for select to authenticated using (public.papel_atual() is not null);
create policy contagens_escrever on public.inventario_contagens for insert to authenticated
  with check (public.tem_papel('admin', 'gerente', 'estoque') and public.inventario_aberto(inventario_id) and contado_por = auth.uid());
create policy contagens_alterar on public.inventario_contagens for update to authenticated
  using (public.tem_papel('admin', 'gerente', 'estoque') and public.inventario_aberto(inventario_id))
  with check (public.tem_papel('admin', 'gerente', 'estoque') and public.inventario_aberto(inventario_id) and contado_por = auth.uid());
create policy contagens_apagar on public.inventario_contagens for delete to authenticated
  using (public.tem_papel('admin', 'gerente', 'estoque') and public.inventario_aberto(inventario_id));

create trigger trg_audit_inventarios after insert or update or delete on public.inventarios
  for each row execute function public.auditar();
create or replace function public.auditar_contagem() returns trigger
language plpgsql security definer set search_path = public as $$
declare reg jsonb := to_jsonb(coalesce(new, old));
begin
  insert into public.auditoria (tabela, registro_id, acao, antes, depois, usuario_id)
  values (tg_table_name, (reg ->> 'inventario_id') || ':' || (reg ->> 'produto_id') || ':' || (reg ->> 'marca_id'), tg_op,
          case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end,
          case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end, auth.uid());
  return coalesce(new, old);
end $$;
revoke execute on function public.auditar_contagem() from public, anon, authenticated;
create trigger trg_audit_contagens after insert or update or delete on public.inventario_contagens
  for each row execute function public.auditar_contagem();

-- Diferenças: contado × sistema (saldo atual), por produto e marca contados.
create or replace function public.diferencas_inventario(inv bigint)
returns table (
  produto_id uuid, codigo text, descricao text, unidade text, marca_id smallint, marca text,
  sistema numeric, contado numeric, diferenca numeric
)
language sql stable security invoker set search_path = public as $$
  select c.produto_id, p.codigo, p.descricao, p.unidade, c.marca_id, ma.nome,
         coalesce(s.saldo, 0), c.quantidade, c.quantidade - coalesce(s.saldo, 0)
  from public.inventario_contagens c
  join public.produtos p on p.id = c.produto_id
  join public.marcas ma on ma.id = c.marca_id
  left join public.saldos_marca s on s.produto_id = c.produto_id and s.marca_id = c.marca_id
  where c.inventario_id = inv
  order by p.descricao, ma.prioridade
$$;

-- Finaliza: gera um AJUSTE com motivo para cada diferença e fecha o inventário (uma vez só).
create or replace function public.finalizar_inventario(inv bigint)
returns jsonb
language plpgsql security invoker set search_path = public as $$
declare
  i public.inventarios;
  d record;
  g uuid := extensions.gen_random_uuid();
  n_entradas integer := 0;
  n_saidas integer := 0;
  n_iguais integer := 0;
begin
  select * into i from public.inventarios where id = inv;
  if not found then
    raise exception 'Inventário não encontrado.' using errcode = 'no_data_found';
  end if;
  if i.status <> 'ABERTO' then
    raise exception 'Este inventário já foi %.', lower(i.status::text) using errcode = 'invalid_parameter_value';
  end if;
  -- Trava para ninguém finalizar ao mesmo tempo (e confere de novo depois da trava).
  select * into i from public.inventarios where id = inv and status = 'ABERTO' for update;
  if not found then
    raise exception 'Este inventário acabou de ser finalizado por outra pessoa.' using errcode = 'invalid_parameter_value';
  end if;

  for d in select * from public.diferencas_inventario(inv) loop
    if d.diferenca > 0 then
      insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, grupo)
      values (d.produto_id, d.marca_id, 'AJUSTE_ENTRADA', d.diferenca, format('Inventário #%s: %s', inv, i.titulo), g);
      n_entradas := n_entradas + 1;
    elsif d.diferenca < 0 then
      insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, grupo)
      values (d.produto_id, d.marca_id, 'AJUSTE_SAIDA', -d.diferenca, format('Inventário #%s: %s', inv, i.titulo), g);
      n_saidas := n_saidas + 1;
    else
      n_iguais := n_iguais + 1;
    end if;
  end loop;

  update public.inventarios set status = 'FINALIZADO', finalizado_por = auth.uid(), finalizado_em = now() where id = inv;
  return jsonb_build_object('ajustes_entrada', n_entradas, 'ajustes_saida', n_saidas, 'sem_diferenca', n_iguais, 'grupo', g);
end $$;

-- Permissões das funções: só usuário logado.
revoke execute on function public.lancar_movimentos(jsonb, public.tipo_movimento, text, text, text) from public, anon;
revoke execute on function public.transferir_entre_marcas(uuid, smallint, smallint, numeric, text) from public, anon;
revoke execute on function public.movimentos_do_dia(date) from public, anon;
revoke execute on function public.conferir_dia(date, text) from public, anon;
revoke execute on function public.diferencas_inventario(bigint) from public, anon;
revoke execute on function public.finalizar_inventario(bigint) from public, anon;
revoke execute on function public.validar_quantidade_unidade() from public, anon, authenticated;
grant execute on function public.lancar_movimentos(jsonb, public.tipo_movimento, text, text, text) to authenticated;
grant execute on function public.transferir_entre_marcas(uuid, smallint, smallint, numeric, text) to authenticated;
grant execute on function public.movimentos_do_dia(date) to authenticated;
grant execute on function public.conferir_dia(date, text) to authenticated;
grant execute on function public.diferencas_inventario(bigint) to authenticated;
grant execute on function public.finalizar_inventario(bigint) to authenticated;
revoke all on public.conferencias_dia, public.inventarios, public.inventario_contagens from anon;
