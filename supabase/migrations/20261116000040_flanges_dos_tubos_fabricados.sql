-- Flanges usadas nos tubos fabricados saem do estoque (Victor, 16/11/2026: "vou colocar flange que a gente usa nos
-- tubos; dá para marcar como saída quando pedirem tubos que vão flange?").
--
-- Ao aprovar o orçamento, cada tubo fabricado com flange ganha no pedido uma linha "FLANGE … p/ tubo do item N",
-- ligada ao produto flange do estoque: reserva na hora e dá saída na etapa Enviado (igual aos outros itens).
-- Cancelou o pedido → a reserva volta.
-- Flanges por tubo (mesma conta do custo do tubo fabricado): flange-flange 2; flange-ponta e flange-bolsa 1;
-- com aba de vedação +1. A flange é achada pela categoria FLANGE AVULSO + DN + PN (da descrição: "PN 10", "PN 10/16";
-- sem PN na descrição vale para qualquer PN). Sem flange cadastrada para o DN: o pedido avisa.

insert into public.categorias (nome)
select 'FLANGE AVULSO' where not exists (select 1 from public.categorias where nome = 'FLANGE AVULSO');

-- "TUBO TFPAV.10 200 2750 (ABA…)" → DN 200, PN 10, 2 flanges.
create or replace function public.flanges_do_tubo(descricao text)
returns table (dn integer, pn integer, flanges integer)
language sql immutable set search_path = public as $$
  select m[4]::integer,
         coalesce(split_part(m[3], '/', 1), '10')::integer,
         (case m[1] when 'TFL' then 2 when 'TFP' then 1 when 'TFJGS' then 1 else 0 end) + (case when m[2] = 'AV' then 1 else 0 end)
    from (select regexp_match(upper(coalesce(descricao, '')), '^\s*TUBO\s+(TFL|TFP|TFJGS|TCL|TK9JGS)(AV)?(?:\.([\d/]+))?\s+(\d+)\s+\d+') m) x
   where m is not null
$$;

-- Produto flange do estoque para o DN e a PN (o mais "exato" primeiro: com a PN escrita, depois sem PN).
create or replace function public.produto_flange(dn integer, pn integer)
returns uuid
language sql stable set search_path = public as $$
  select p.id
    from public.produtos p join public.categorias c on c.id = p.categoria_id
   where c.nome = 'FLANGE AVULSO' and p.ativo and p.excluido_em is null and p.dn = produto_flange.dn
     and (upper(p.descricao) !~ 'PN\s*\d' or pn::text = any (string_to_array((regexp_match(upper(p.descricao), 'PN\s*([\d/]+)'))[1], '/')))
   order by (upper(p.descricao) ~ 'PN\s*\d') desc, p.descricao
   limit 1
$$;

create or replace function public.aprovar_orcamento(orc bigint)
 returns bigint
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  o public.orcamentos;
  ped bigint;
  it record;
  novo_item bigint;
  reservado numeric;
  tot numeric;
  faltas integer := 0;
  fl record;
  pfl uuid;
  sem_flange text[] := '{}';
begin
  perform public.exigir_vendas();
  select * into o from public.orcamentos where id = orc for update;
  if not found then raise exception 'Orçamento não encontrado.' using errcode = 'no_data_found'; end if;
  if not o.atual then raise exception 'Só a versão atual pode ser aprovada.' using errcode = 'invalid_parameter_value'; end if;
  if not public.pode_mexer_orcamento(orc) then
    raise exception 'Só quem fez o orçamento (ou Gerente/Admin) pode aprová-lo.' using errcode = 'insufficient_privilege';
  end if;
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

    -- Tubo fabricado com flange: linha das flanges do estoque (reserva agora, saída no Enviado).
    if it.origem = 'FABRICADO' then
      select * into fl from public.flanges_do_tubo(it.descricao);
      if fl.flanges > 0 and it.unidade = 'UN' then
        pfl := public.produto_flange(fl.dn, fl.pn);
        if pfl is null then
          sem_flange := array_append(sem_flange, format('DN %s PN %s', fl.dn, fl.pn));
        else
          insert into public.pedido_itens (pedido_id, ordem, descricao, unidade, quantidade, produto_id, situacao)
          select ped, it.ordem, format('%s — p/ tubo do item %s', p.descricao, it.ordem), 'UN', it.quantidade * fl.flanges, p.id, 'PENDENTE'
            from public.produtos p where p.id = pfl
          returning id into novo_item;
          reservado := public.reservar(novo_item, pfl, it.quantidade * fl.flanges);
          if reservado >= it.quantidade * fl.flanges then
            update public.pedido_itens set situacao = 'ESTOQUE' where id = novo_item;
          else
            faltas := faltas + 1;
          end if;
        end if;
      end if;
    end if;
  end loop;

  insert into public.pedido_eventos (pedido_id, tipo, para, texto)
  values (ped, 'ETAPA', 'VENDIDO', format('Orçamento nº %s aprovado.%s%s', o.numero,
          case when faltas > 0 then format(' %s item(ns) sem saldo suficiente no estoque.', faltas) else '' end,
          case when cardinality(sem_flange) > 0
               then format(' Sem flange cadastrada no estoque para: %s (cadastre em FLANGE AVULSO).', array_to_string(array(select distinct unnest(sem_flange)), ', '))
               else '' end));
  perform public.notificar(ped,
    format('Novo pedido nº %s: %s (orçamento nº %s).%s', (select numero from public.pedidos where id = ped), coalesce(o.cliente_nome, 'sem cliente'), o.numero,
           case when exists (select 1 from public.reservas r join public.pedido_itens i on i.id = r.pedido_item_id where i.pedido_id = ped and r.status = 'ATIVA')
                then ' Itens reservados no estoque.' else '' end),
    exists (select 1 from public.reservas r join public.pedido_itens i on i.id = r.pedido_item_id where i.pedido_id = ped and r.status = 'ATIVA'));
  return ped;
end $function$;

notify pgrst, 'reload schema';
