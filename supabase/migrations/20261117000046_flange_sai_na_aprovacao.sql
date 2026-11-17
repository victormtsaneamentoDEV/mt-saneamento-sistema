-- Flange dos tubos fabricados sai do estoque JÁ NA APROVAÇÃO do orçamento (Victor, 17/11/2026: "quando orçar um tubo
-- que vai flange e o orçamento for aprovado, lançar a saída dele do estoque com base na sua PN e DN").
-- Antes: reservava na aprovação e saía no Enviado. Agora a reserva é baixada na hora (movimento SAIDA com motivo
-- "Pedido nº X — cliente — flange p/ tubo fabricado do item N"); o Enviado só baixa reservas ATIVAS, então não baixa
-- de novo. Sem saldo suficiente: sai o que tem e o pedido avisa a falta. Pedido cancelado não devolve a flange
-- (pode já ter sido usada): se voltar, lançar entrada.

-- Correção: em produto_flange o nome "pn" era lido como a coluna do produto (não a PN pedida), então flange "10/16"
-- (DN 100/150) nunca era achada e uma flange PN 10 servia para tubo de qualquer PN. Agora usa produto_flange.pn.

create or replace function public.produto_flange(dn integer, pn integer)
returns uuid
language sql stable set search_path = public as $$
  select p.id
    from public.produtos p join public.categorias c on c.id = p.categoria_id
   where c.nome = 'FLANGE AVULSO' and p.ativo and p.excluido_em is null and p.dn = produto_flange.dn
     and (coalesce(p.pn, (regexp_match(upper(p.descricao), 'PN\s*([\d/]+)'))[1]) is null
          or produto_flange.pn::text = any (string_to_array(coalesce(p.pn, (regexp_match(upper(p.descricao), 'PN\s*([\d/]+)'))[1]), '/')))
   order by (coalesce(p.pn, (regexp_match(upper(p.descricao), 'PN\s*([\d/]+)'))[1]) is not null) desc, p.descricao
   limit 1
$$;

CREATE OR REPLACE FUNCTION public.aprovar_orcamento(orc bigint)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
  rf record;
  mov uuid;
  g uuid := extensions.gen_random_uuid();
  ped_num bigint;
  baixou_flange numeric := 0;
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
  select numero into ped_num from public.pedidos where id = ped;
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

    -- Tubo fabricado com flange: linha das flanges do estoque, com SAÍDA já na aprovação (vão para a fabricação).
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
          for rf in select * from public.reservas where pedido_item_id = novo_item and status = 'ATIVA' loop
            insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, grupo, usuario_id)
            values (rf.produto_id, rf.marca_id, 'SAIDA', rf.quantidade,
                    format('Pedido nº %s — %s — flange p/ tubo fabricado do item %s', ped_num, coalesce(o.cliente_nome, 'sem cliente'), it.ordem),
                    g, auth.uid())
            returning id into mov;
            update public.reservas set status = 'BAIXADA', movimento_id = mov where id = rf.id;
            baixou_flange := baixou_flange + rf.quantidade;
          end loop;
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
  values (ped, 'ETAPA', 'VENDIDO', format('Orçamento nº %s aprovado.%s%s%s', o.numero,
          case when faltas > 0 then format(' %s item(ns) sem saldo suficiente no estoque.', faltas) else '' end,
          case when cardinality(sem_flange) > 0
               then format(' Sem flange cadastrada no estoque para: %s (cadastre em FLANGE AVULSO).', array_to_string(array(select distinct unnest(sem_flange)), ', '))
               else '' end,
          case when baixou_flange > 0 then format(' Saída de %s flange(s) do estoque para os tubos fabricados.', trim_scale(baixou_flange)) else '' end));
  perform public.notificar(ped,
    format('Novo pedido nº %s: %s (orçamento nº %s).%s', (select numero from public.pedidos where id = ped), coalesce(o.cliente_nome, 'sem cliente'), o.numero,
           case when exists (select 1 from public.reservas r join public.pedido_itens i on i.id = r.pedido_item_id where i.pedido_id = ped and r.status = 'ATIVA')
                then ' Itens reservados no estoque.' else '' end),
    exists (select 1 from public.reservas r join public.pedido_itens i on i.id = r.pedido_item_id where i.pedido_id = ped and r.status = 'ATIVA'));
  return ped;
end $function$;

notify pgrst, 'reload schema';
