-- NCM de entrada (Victor, 15/12/2026: "vai ser os NCM de entrada… das notas da PAM e alguns fornecedores… vamos ir criando
-- isso fora… quando tiver pronto… vamos trocar tudo"). Campo separado; o NCM da MT (produtos.ncm) não muda.
-- As notas de compra passam a preencher ncm_entrada (só se vazio).
alter table public.produtos add column if not exists ncm_entrada text
  check (ncm_entrada is null or ncm_entrada ~ '^\d{8}$');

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
        select ncm_entrada into ncm_atual from public.produtos where id = pid;
        if ncm_atual is null then
          update public.produtos set ncm_entrada = ncm_item where id = pid; novos := novos + 1;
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
    update public.produtos set ncm_entrada = r.ncm where id = produto and ncm_entrada is null;
  end if;
  return k;
end $f$;


create or replace function public.definir_ncm_entrada(produto uuid, ncm text)
 returns void language plpgsql security definer set search_path to 'public'
as $f$
declare v text := nullif(regexp_replace(coalesce(ncm,''), '\D', '', 'g'), '');
begin
  if not public.tem_papel('admin','gerente','estoque') then raise exception 'Sem permissão.'; end if;
  if v is not null and length(v) <> 8 then raise exception 'NCM tem 8 dígitos.'; end if;
  update public.produtos set ncm_entrada = v where id = produto;
end $f$;
revoke execute on function public.definir_ncm_entrada(uuid, text) from public, anon;
grant execute on function public.definir_ncm_entrada(uuid, text) to authenticated;
