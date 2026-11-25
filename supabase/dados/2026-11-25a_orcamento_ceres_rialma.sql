-- JÁ APLICADO em 25/11/2026. Não rodar de novo.
-- Orçamento EMPREENDIMENTOS IMOBILIARIOS CERES RIALMA SPE (cliente 3318, CERES/GO), vendedor Victor (admin).
-- Fontes: E = estoque, P = tabela PAM CIF, F = tubo fabricado (packages/regras/src/tubos.ts, PAM CIF: TK9JGSAZ + FA.10_SP).
-- Fora (sem preço no sistema): ventosa roscada 1", manômetro, tê de redução FG 1"x1/2", registro bronze 1", niple duplo FG 1".
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
create temp table spec (ord int, tipo text, chave text, qtd numeric, custo numeric) on commit drop;
insert into spec values (1,'P','306487',1,null),(2,'F','TUBO TFL.10 300 1200',1,2199.1679),(3,'E','306071',1,null),(4,'E','342636',1,null),(5,'F','TUBO TFP.10 250 1400',1,1440.6363),(6,'F','TUBO TFP.10 300 1350',1,1711.1672),(7,'E','342635',2,null),(8,'E','902d0740',1,null);
create temp table novo on commit drop as select public.criar_orcamento(3318) id;
update public.orcamentos set obra = 'CERES/GO' where id = (select id from novo);
insert into public.orcamento_itens (orcamento_id, ordem, origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao,
                                    unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi, entrega)
select (select id from novo), s.ord, x.origem, x.marca, x.codigo, x.produto_id, x.descricao,
       case when x.descricao ~ '^ANEL' then 'BOR' when x.descricao ~ '^PARAFUSO' then 'AÇO'
            when x.descricao ~ '^(TOCO|TUBO TF)' then 'FF' else 'FFD' end,
       'ÁGUA', x.unidade, s.qtd, x.custo, x.ipi, 1, 0, x.entrega
  from spec s
  cross join lateral (
    select 'ESTOQUE' origem, null::text marca, p.codigo, p.id produto_id, e.descricao, e.unidade, e.valor_unitario custo,
           coalesce(p.aliquota_ipi, 0.0325) ipi, case when e.saldo >= s.qtd then 'IMEDIATO' else '15' end entrega
      from public.produtos p join public.estoque_valorizado e on e.id = p.id
     where s.tipo = 'E' and p.codigo = s.chave and p.excluido_em is null
    union all
    select 'TABELA', v.marca, v.codigo, null, v.descricao, case when v.unidade = 'M' then 'M' else 'UN' end,
           case when v.marca = 'ANGOLINI' then v.preco_sem_ipi else v.preco_com_ipi end,
           case when v.marca = 'ANGOLINI' then 0 else coalesce(v.ipi, 0.0325) end, '15'
      from public.precos_vigentes v
     where s.tipo in ('P','M','A') and v.codigo = s.chave
       and v.marca = case when s.tipo = 'A' then 'ANGOLINI' else 'PAM' end and (s.tipo = 'A' or v.modalidade = 'CIF')
    union all
    select 'FABRICADO', 'MT', null, null, s.chave, 'UN', s.custo, 0.0325, '15' where s.tipo = 'F'
  ) x;
select json_build_object('orcamento', (select row_to_json(o) from (select numero, versao, obra, vendedor_id, cliente_nome from public.orcamentos where id = (select id from novo)) o),
  'itens_spec', (select count(*) from spec), 'itens', (select count(*) from public.orcamento_itens where orcamento_id = (select id from novo)),
  'uf',(select entrega_uf from public.orcamentos where id=(select id from novo)),'total', (select sum(quantidade * preco_com_ipi) from public.orcamento_itens where orcamento_id = (select id from novo)),
  'custo', (select sum(quantidade * custo_com_ipi) from public.orcamento_itens where orcamento_id = (select id from novo))) r;
commit;
