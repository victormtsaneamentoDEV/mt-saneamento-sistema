-- Compras (pedidos de reposição do estoque) — Victor, 16/11/2026: "uma aba para fazer pedidos para abastecer o
-- estoque, como entrada de itens, mas como não chegou ainda fica como algo para ver que já pediu; quando chegar,
-- lançar entrada automática no estoque".
--
-- Compra = pedido ao fornecedor (fica "a caminho"). Ao chegar (tudo ou parte), receber_compra lança ENTRADA no
-- estoque de cada item (motivo "Compra nº X — fornecedor", documento = NF) e marca o recebido.
-- Quem cria: Admin, Gerente, Vendas, Estoque. Quem recebe (lança entrada): Admin, Gerente, Estoque.

create type public.status_compra as enum ('PEDIDO', 'PARCIAL', 'RECEBIDA', 'CANCELADA');

create table public.compras (
  id            bigint generated always as identity primary key,
  fornecedor    text not null check (length(trim(fornecedor)) >= 2),
  pedido_fornecedor text,                         -- nº do pedido/orçamento no fornecedor
  previsao      date,
  observacoes   text,
  status        public.status_compra not null default 'PEDIDO',
  criado_por    uuid default auth.uid() references auth.users (id),
  criado_em     timestamptz not null default now(),
  recebida_em   timestamptz,
  cancelada_em  timestamptz
);

create table public.compra_itens (
  id            bigint generated always as identity primary key,
  compra_id     bigint not null references public.compras (id) on delete cascade,
  ordem         integer not null,
  produto_id    uuid not null references public.produtos (id),
  marca_id      smallint not null references public.marcas (id),
  quantidade    numeric(14, 3) not null check (quantidade > 0),
  recebido      numeric(14, 3) not null default 0,
  custo_com_ipi numeric(14, 4) check (custo_com_ipi is null or custo_com_ipi >= 0),
  check (recebido >= 0 and recebido <= quantidade)
);
create index compra_itens_compra_idx on public.compra_itens (compra_id, ordem);
create index compra_itens_produto_idx on public.compra_itens (produto_id);

create trigger trg_audit_compras after insert or update or delete on public.compras for each row execute function public.auditar();
create trigger trg_audit_compra_itens after insert or update or delete on public.compra_itens for each row execute function public.auditar();

alter table public.compras enable row level security;
alter table public.compra_itens enable row level security;
create policy compras_ler on public.compras for select to authenticated using (public.papel_atual() is not null);
create policy compra_itens_ler on public.compra_itens for select to authenticated using (public.papel_atual() is not null);
create policy compras_criar on public.compras for insert to authenticated
  with check (public.tem_papel('admin', 'gerente', 'vendas', 'estoque'));
create policy compras_alterar on public.compras for update to authenticated
  using (public.tem_papel('admin', 'gerente', 'vendas', 'estoque')) with check (public.tem_papel('admin', 'gerente', 'vendas', 'estoque'));
create policy compra_itens_criar on public.compra_itens for insert to authenticated
  with check (public.tem_papel('admin', 'gerente', 'vendas', 'estoque'));
create policy compra_itens_alterar on public.compra_itens for update to authenticated
  using (public.tem_papel('admin', 'gerente', 'vendas', 'estoque')) with check (public.tem_papel('admin', 'gerente', 'vendas', 'estoque'));

-- O que está a caminho por produto (compras abertas).
create view public.compras_a_caminho with (security_invoker = true) as
  select i.produto_id, sum(i.quantidade - i.recebido) as a_caminho,
         array_agg(distinct c.id order by c.id) as compras
    from public.compra_itens i join public.compras c on c.id = i.compra_id
   where c.status in ('PEDIDO', 'PARCIAL') and i.quantidade > i.recebido
   group by i.produto_id;
grant select on public.compras_a_caminho to authenticated;

-- Criar compra: itens = [{produto_id, marca_id, quantidade, custo_com_ipi?}]
create or replace function public.criar_compra(fornecedor text, itens jsonb, pedido_fornecedor text default null,
                                               previsao date default null, observacoes text default null)
returns bigint
language plpgsql security invoker set search_path = public as $$
declare
  nova bigint;
  it jsonb;
  n integer := 0;
begin
  if not public.tem_papel('admin', 'gerente', 'vendas', 'estoque') then
    raise exception 'Seu papel não permite registrar compras.' using errcode = 'insufficient_privilege';
  end if;
  if jsonb_typeof(itens) <> 'array' or jsonb_array_length(itens) = 0 then
    raise exception 'Adicione pelo menos um item.' using errcode = 'invalid_parameter_value';
  end if;
  insert into public.compras (fornecedor, pedido_fornecedor, previsao, observacoes)
  values (upper(trim(fornecedor)), nullif(trim(pedido_fornecedor), ''), previsao, nullif(trim(observacoes), ''))
  returning id into nova;
  for it in select value from jsonb_array_elements(itens) loop
    n := n + 1;
    insert into public.compra_itens (compra_id, ordem, produto_id, marca_id, quantidade, custo_com_ipi)
    values (nova, n, (it ->> 'produto_id')::uuid, (it ->> 'marca_id')::smallint, (it ->> 'quantidade')::numeric,
            nullif(it ->> 'custo_com_ipi', '')::numeric);
  end loop;
  return nova;
end $$;

-- Receber: itens = [{item_id, quantidade}] (quantidade que chegou agora). Lança ENTRADA e atualiza o status.
create or replace function public.receber_compra(compra bigint, itens jsonb, nota text)
returns integer
language plpgsql security invoker set search_path = public as $$
declare
  c public.compras;
  it jsonb;
  ci public.compra_itens;
  q numeric;
  lote uuid := extensions.gen_random_uuid();
  n integer := 0;
begin
  if not public.tem_papel('admin', 'gerente', 'estoque') then
    raise exception 'Só Admin, Gerente ou Estoque lançam a entrada da compra.' using errcode = 'insufficient_privilege';
  end if;
  select * into c from public.compras where id = compra for update;
  if not found then raise exception 'Compra não encontrada.' using errcode = 'no_data_found'; end if;
  if c.status not in ('PEDIDO', 'PARCIAL') then
    raise exception 'Esta compra já foi recebida ou cancelada.' using errcode = 'invalid_parameter_value';
  end if;
  if nullif(trim(nota), '') is null then
    raise exception 'Informe a nota fiscal.' using errcode = 'invalid_parameter_value';
  end if;
  for it in select value from jsonb_array_elements(itens) loop
    q := (it ->> 'quantidade')::numeric;
    continue when q is null or q = 0;
    select * into ci from public.compra_itens where id = (it ->> 'item_id')::bigint and compra_id = compra for update;
    if not found then raise exception 'Item não é desta compra.' using errcode = 'invalid_parameter_value'; end if;
    if q < 0 or ci.recebido + q > ci.quantidade then
      raise exception 'Quantidade maior que o que falta chegar (item %).', ci.ordem using errcode = 'check_violation';
    end if;
    insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, documento, grupo)
    values (ci.produto_id, ci.marca_id, 'ENTRADA', q, format('Compra nº %s — %s', c.id, c.fornecedor), trim(nota), lote);
    update public.compra_itens set recebido = recebido + q where id = ci.id;
    n := n + 1;
  end loop;
  if n = 0 then raise exception 'Nenhuma quantidade para receber.' using errcode = 'invalid_parameter_value'; end if;
  update public.compras
     set status = case when exists (select 1 from public.compra_itens where compra_id = compra and recebido < quantidade)
                       then 'PARCIAL'::public.status_compra else 'RECEBIDA'::public.status_compra end,
         recebida_em = case when exists (select 1 from public.compra_itens where compra_id = compra and recebido < quantidade)
                            then recebida_em else now() end
   where id = compra;
  return n;
end $$;

-- Cancelar: o que não chegou deixa de estar "a caminho" (o que já entrou continua no estoque).
create or replace function public.cancelar_compra(compra bigint)
returns void
language plpgsql security invoker set search_path = public as $$
begin
  if not public.tem_papel('admin', 'gerente', 'vendas', 'estoque') then
    raise exception 'Seu papel não permite cancelar compras.' using errcode = 'insufficient_privilege';
  end if;
  update public.compras set status = 'CANCELADA', cancelada_em = now()
   where id = compra and status in ('PEDIDO', 'PARCIAL');
  if not found then raise exception 'Esta compra já foi recebida ou cancelada.' using errcode = 'invalid_parameter_value'; end if;
end $$;

revoke execute on function public.criar_compra(text, jsonb, text, date, text) from public, anon;
revoke execute on function public.receber_compra(bigint, jsonb, text) from public, anon;
revoke execute on function public.cancelar_compra(bigint) from public, anon;
grant execute on function public.criar_compra(text, jsonb, text, date, text) to authenticated;
grant execute on function public.receber_compra(bigint, jsonb, text) to authenticated;
grant execute on function public.cancelar_compra(bigint) to authenticated;

notify pgrst, 'reload schema';
