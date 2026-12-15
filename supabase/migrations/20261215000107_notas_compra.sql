-- Notas de compra (XML) para o NCM de cada produto (Victor, 15/12/2026: "preciso da nota de cada categoria/produto…
-- com essa nova reforma tributária"). Só notas de COMPRA. O sistema lê os itens, liga ao produto (código do fornecedor
-- já ligado antes → código SAP/código → nome igual) e grava o NCM no produto que ainda não tem.

alter table public.produtos add column if not exists ncm text
  check (ncm is null or ncm ~ '^\d{8}$');

create table if not exists public.notas_compra (
  id bigint generated always as identity primary key,
  chave text not null unique check (chave ~ '^\d{44}$'),
  numero text not null,
  serie text,
  emitida_em timestamptz,
  fornecedor_doc text,
  fornecedor_nome text,
  valor numeric(14,2),
  importada_por uuid default auth.uid() references auth.users(id),
  importada_em timestamptz not null default now()
);

create table if not exists public.notas_compra_itens (
  id bigint generated always as identity primary key,
  nota_id bigint not null references public.notas_compra(id) on delete cascade,
  ordem int not null,
  codigo text,
  descricao text not null,
  ncm text,
  cfop text,
  unidade text,
  quantidade numeric(14,4),
  valor_unit numeric(16,6),
  valor_total numeric(14,2),
  produto_id uuid references public.produtos(id),
  ligado_por text check (ligado_por in ('MEMORIA','CODIGO','NOME','MANUAL'))
);
create index if not exists notas_compra_itens_nota on public.notas_compra_itens(nota_id);
create index if not exists notas_compra_itens_produto on public.notas_compra_itens(produto_id);

-- Código do fornecedor ligado à mão: a próxima nota do mesmo fornecedor liga sozinha.
create table if not exists public.produto_codigos_fornecedor (
  fornecedor_doc text not null,
  codigo text not null,
  produto_id uuid not null references public.produtos(id) on delete cascade,
  primary key (fornecedor_doc, codigo)
);

alter table public.notas_compra enable row level security;
alter table public.notas_compra_itens enable row level security;
alter table public.produto_codigos_fornecedor enable row level security;
create policy notas_compra_ver on public.notas_compra for select to authenticated
  using (public.tem_papel('admin','gerente','estoque'));
create policy notas_compra_itens_ver on public.notas_compra_itens for select to authenticated
  using (public.tem_papel('admin','gerente','estoque'));
create policy produto_codigos_fornecedor_ver on public.produto_codigos_fornecedor for select to authenticated
  using (public.tem_papel('admin','gerente','estoque'));
create policy notas_compra_apagar on public.notas_compra for delete to authenticated
  using (public.tem_papel('admin','gerente'));
revoke all on public.notas_compra, public.notas_compra_itens, public.produto_codigos_fornecedor from anon;

-- Grava a nota e os itens, liga e preenche o NCM. Retorna quantos itens ligaram e quantos NCMs entraram.
create or replace function public.registrar_nota_compra(nota jsonb, itens jsonb)
 returns jsonb language plpgsql security definer set search_path to 'public'
as $f$
declare
  nid bigint; it jsonb; pid uuid; como text; n int := 0; lig int := 0; novos int := 0; difere int := 0;
  doc text := nullif(regexp_replace(coalesce(nota->>'fornecedor_doc',''), '\D', '', 'g'), '');
  nome text; ncm_item text; ncm_atual text;
begin
  if not public.tem_papel('admin','gerente','estoque') then
    raise exception 'Só Admin, Gerente e Estoque importam notas de compra.';
  end if;
  if exists (select 1 from public.notas_compra where chave = nota->>'chave') then
    raise exception 'Nota já importada (chave %).', nota->>'chave';
  end if;
  insert into public.notas_compra (chave, numero, serie, emitida_em, fornecedor_doc, fornecedor_nome, valor)
  values (nota->>'chave', nota->>'numero', nota->>'serie', (nota->>'emitida_em')::timestamptz, doc,
          nota->>'fornecedor_nome', (nota->>'valor')::numeric)
  returning id into nid;

  for it in select * from jsonb_array_elements(itens) loop
    n := n + 1; pid := null; como := null;
    ncm_item := nullif(regexp_replace(coalesce(it->>'ncm',''), '\D', '', 'g'), '');
    if ncm_item is not null and length(ncm_item) <> 8 then ncm_item := null; end if;
    if doc is not null and it->>'codigo' is not null then
      select produto_id into pid from public.produto_codigos_fornecedor
       where fornecedor_doc = doc and codigo = it->>'codigo';
      if pid is not null then como := 'MEMORIA'; end if;
    end if;
    if pid is null and nullif(it->>'codigo','') is not null then
      select id into pid from public.produtos
       where ativo and excluido_em is null and (codigo_sap = it->>'codigo' or codigo = it->>'codigo')
       order by (codigo_sap = it->>'codigo') desc limit 1;
      if pid is not null then como := 'CODIGO'; end if;
    end if;
    if pid is null then
      nome := upper(regexp_replace(trim(it->>'descricao'), '\s+', ' ', 'g'));
      select id into pid from public.produtos
       where ativo and excluido_em is null and upper(regexp_replace(trim(descricao), '\s+', ' ', 'g')) = nome limit 1;
      if pid is not null then como := 'NOME'; end if;
    end if;
    insert into public.notas_compra_itens (nota_id, ordem, codigo, descricao, ncm, cfop, unidade, quantidade,
                                           valor_unit, valor_total, produto_id, ligado_por)
    values (nid, n, nullif(it->>'codigo',''), it->>'descricao', ncm_item, it->>'cfop', it->>'unidade',
            (it->>'quantidade')::numeric, (it->>'valor_unit')::numeric, (it->>'valor_total')::numeric, pid, como);
    if pid is not null then
      lig := lig + 1;
      if ncm_item is not null then
        select ncm into ncm_atual from public.produtos where id = pid;
        if ncm_atual is null then
          update public.produtos set ncm = ncm_item where id = pid; novos := novos + 1;
        elsif ncm_atual <> ncm_item then difere := difere + 1;
        end if;
      end if;
    end if;
  end loop;
  return jsonb_build_object('nota_id', nid, 'itens', n, 'ligados', lig, 'ncm_novos', novos, 'ncm_diferente', difere);
end $f$;

-- Liga à mão um item ao produto (lembra o código do fornecedor e liga os outros itens iguais já importados).
create or replace function public.ligar_item_nota_compra(item bigint, produto uuid)
 returns int language plpgsql security definer set search_path to 'public'
as $f$
declare r record; k int;
begin
  if not public.tem_papel('admin','gerente','estoque') then
    raise exception 'Só Admin, Gerente e Estoque ligam itens.';
  end if;
  select i.codigo, i.descricao, i.ncm, n.fornecedor_doc into r
    from public.notas_compra_itens i join public.notas_compra n on n.id = i.nota_id where i.id = item;
  if not found then raise exception 'Item não encontrado.'; end if;
  if not exists (select 1 from public.produtos where id = produto) then raise exception 'Produto não encontrado.'; end if;
  if r.fornecedor_doc is not null and r.codigo is not null then
    insert into public.produto_codigos_fornecedor values (r.fornecedor_doc, r.codigo, produto)
    on conflict (fornecedor_doc, codigo) do update set produto_id = excluded.produto_id;
  end if;
  update public.notas_compra_itens i set produto_id = produto, ligado_por = 'MANUAL'
    from public.notas_compra n
   where n.id = i.nota_id and i.produto_id is null
     and (i.id = item or (r.codigo is not null and i.codigo = r.codigo and n.fornecedor_doc is not distinct from r.fornecedor_doc));
  get diagnostics k = row_count;
  if r.ncm is not null then
    update public.produtos set ncm = r.ncm where id = produto and ncm is null;
  end if;
  return k;
end $f$;

-- NCM digitado à mão no produto (sem nota).
create or replace function public.definir_ncm_produto(produto uuid, ncm text)
 returns void language plpgsql security definer set search_path to 'public'
as $f$
begin
  if not public.tem_papel('admin','gerente','estoque') then raise exception 'Sem permissão.'; end if;
  update public.produtos set ncm = nullif(regexp_replace(coalesce(definir_ncm_produto.ncm,''), '\D', '', 'g'), '')
   where id = produto;
end $f$;

revoke execute on function public.registrar_nota_compra(jsonb, jsonb), public.ligar_item_nota_compra(bigint, uuid),
  public.definir_ncm_produto(uuid, text) from public, anon;
grant execute on function public.registrar_nota_compra(jsonb, jsonb), public.ligar_item_nota_compra(bigint, uuid),
  public.definir_ncm_produto(uuid, text) to authenticated;
