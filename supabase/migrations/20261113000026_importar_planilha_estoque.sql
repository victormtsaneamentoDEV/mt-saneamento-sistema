-- Importar a planilha do estoque (pedido do Victor, 13/11/2026).
-- A planilha traz a contagem real por produto e marca: o sistema gera AJUSTES com motivo até o saldo bater
-- (o saldo nunca é trocado direto). Custo novo vira histórico em `custos`. Produto que não existe é cadastrado.
-- Quem pode: Admin, Gerente e Estoque (Leandro). As permissões de cada parte seguem o RLS de sempre:
-- Estoque não grava custo nem cadastra produto (a tela já tira essas partes antes de chamar).

create table public.importacoes_estoque (
  id          bigint generated always as identity primary key,
  arquivo     text not null,
  hash        text not null unique,
  resumo      jsonb not null default '{}'::jsonb,
  grupo       uuid,
  criado_por  uuid not null default auth.uid() references auth.users (id),
  criado_em   timestamptz not null default now()
);

alter table public.importacoes_estoque enable row level security;
create policy importacoes_estoque_ler on public.importacoes_estoque for select to authenticated
  using (public.tem_papel('admin', 'gerente', 'estoque'));
create policy importacoes_estoque_criar on public.importacoes_estoque for insert to authenticated
  with check (public.tem_papel('admin', 'gerente', 'estoque') and criado_por = (select auth.uid()));
create policy importacoes_estoque_resumo on public.importacoes_estoque for update to authenticated
  using (public.tem_papel('admin', 'gerente', 'estoque') and criado_por = (select auth.uid()))
  with check (public.tem_papel('admin', 'gerente', 'estoque') and criado_por = (select auth.uid()));
revoke all on public.importacoes_estoque from anon;
grant select, insert, update on public.importacoes_estoque to authenticated;

create trigger trg_audit_importacoes_estoque after insert or update or delete on public.importacoes_estoque
  for each row execute function public.auditar();

-- itens: [{
--   "produto_id": "uuid" | null,
--   "novo": {"codigo": "...", "descricao": "...", "unidade": "UN", "categoria": "...", "dn": 150} | null,
--   "marca_id": 1 | null, "quantidade": 10 | null, "custo": 12.5 | null
-- }]
-- quantidade = contagem real daquela marca (o ajuste é a diferença para o saldo atual, calculada aqui dentro).
create or replace function public.importar_planilha_estoque(arquivo text, hash text, itens jsonb)
returns jsonb
language plpgsql security invoker set search_path = public as $$
declare
  imp_id bigint;
  g uuid := extensions.gen_random_uuid();
  motivo_txt text := format('Planilha do estoque: %s', left(arquivo, 150));
  it jsonb;
  pid uuid;
  cat_id integer;
  saldo_atual numeric;
  dif numeric;
  custo_atual numeric;
  n_novos integer := 0;
  n_entradas integer := 0;
  n_saidas integer := 0;
  n_iguais integer := 0;
  n_custos integer := 0;
  res jsonb;
begin
  if not public.tem_papel('admin', 'gerente', 'estoque') then
    raise exception 'Só Admin, Gerente ou Estoque importam a planilha do estoque.' using errcode = 'insufficient_privilege';
  end if;
  if jsonb_typeof(itens) <> 'array' or jsonb_array_length(itens) = 0 then
    raise exception 'A planilha não tem nenhuma linha para gravar.' using errcode = 'invalid_parameter_value';
  end if;
  if exists (select 1 from public.importacoes_estoque i where i.hash = importar_planilha_estoque.hash) then
    raise exception 'Esta planilha já foi importada antes. Se mudou alguma coisa, salve de novo e importe o arquivo novo.'
      using errcode = 'unique_violation';
  end if;

  insert into public.importacoes_estoque (arquivo, hash, grupo) values (left(arquivo, 200), importar_planilha_estoque.hash, g)
  returning id into imp_id;

  for it in select * from jsonb_array_elements(itens) loop
    pid := nullif(it ->> 'produto_id', '')::uuid;

    -- Produto novo: cadastra (categoria pelo nome; cria se não existir).
    if pid is null then
      if it -> 'novo' is null or jsonb_typeof(it -> 'novo') <> 'object' then
        raise exception 'Linha sem produto.' using errcode = 'invalid_parameter_value';
      end if;
      cat_id := null;
      if nullif(trim(it -> 'novo' ->> 'categoria'), '') is not null then
        select id into cat_id from public.categorias where nome = upper(trim(it -> 'novo' ->> 'categoria'));
        if cat_id is null then
          insert into public.categorias (nome) values (upper(trim(it -> 'novo' ->> 'categoria'))) returning id into cat_id;
        end if;
      end if;
      insert into public.produtos (codigo, descricao, unidade, categoria_id, dn, medida)
      values (
        coalesce(nullif(upper(trim(it -> 'novo' ->> 'codigo')), ''), 'PLAN-' || upper(substr(md5(extensions.gen_random_uuid()::text), 1, 8))),
        upper(trim(it -> 'novo' ->> 'descricao')),
        coalesce(nullif(it -> 'novo' ->> 'unidade', ''), 'UN'),
        cat_id,
        nullif(it -> 'novo' ->> 'dn', '')::integer,
        case when nullif(it -> 'novo' ->> 'dn', '') is not null then 'DN ' || (it -> 'novo' ->> 'dn') end
      )
      returning id into pid;
      n_novos := n_novos + 1;
    end if;

    -- Custo (com IPI): só grava se mudou.
    if nullif(it ->> 'custo', '') is not null then
      select v.custo_com_ipi into custo_atual from public.custos_vigentes v
      where v.produto_id = pid and v.marca_id is null;
      if custo_atual is distinct from round((it ->> 'custo')::numeric, 4) then
        insert into public.custos (produto_id, custo_com_ipi, fonte)
        values (pid, round((it ->> 'custo')::numeric, 4), motivo_txt);
        n_custos := n_custos + 1;
      end if;
    end if;

    -- Contagem: ajusta até bater com o que foi contado naquela marca.
    if nullif(it ->> 'quantidade', '') is not null then
      if nullif(it ->> 'marca_id', '') is null then
        raise exception 'Linha com quantidade e sem marca.' using errcode = 'invalid_parameter_value';
      end if;
      if (it ->> 'quantidade')::numeric < 0 then
        raise exception 'Quantidade contada não pode ser negativa.' using errcode = 'check_violation';
      end if;
      select coalesce(sum(s.saldo), 0) into saldo_atual from public.saldos_marca s
      where s.produto_id = pid and s.marca_id = (it ->> 'marca_id')::smallint;
      dif := (it ->> 'quantidade')::numeric - saldo_atual;
      if dif > 0 then
        insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, grupo)
        values (pid, (it ->> 'marca_id')::smallint, 'AJUSTE_ENTRADA', dif, motivo_txt, g);
        n_entradas := n_entradas + 1;
      elsif dif < 0 then
        insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, grupo)
        values (pid, (it ->> 'marca_id')::smallint, 'AJUSTE_SAIDA', -dif, motivo_txt, g);
        n_saidas := n_saidas + 1;
      else
        n_iguais := n_iguais + 1;
      end if;
    end if;
  end loop;

  res := jsonb_build_object(
    'importacao', imp_id, 'grupo', g, 'produtos_novos', n_novos, 'ajustes_entrada', n_entradas,
    'ajustes_saida', n_saidas, 'sem_diferenca', n_iguais, 'custos', n_custos
  );
  update public.importacoes_estoque set resumo = res where id = imp_id;
  return res;
end $$;

revoke execute on function public.importar_planilha_estoque(text, text, jsonb) from public, anon;
grant execute on function public.importar_planilha_estoque(text, text, jsonb) to authenticated;
notify pgrst, 'reload schema';
