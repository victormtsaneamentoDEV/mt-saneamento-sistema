-- JÁ APLICADO em 26/11/2026. Não rodar de novo.
-- Victor (WhatsApp): "Anel JTI DN 100 9 unid; 150 4; 200 5; 250 3; 500 2" → não existiam; categoria nova
-- ANEL TRAVA INTERNA (JTI), produtos com o SAP da PAM (ATIEPDM; DN 250 = ATIEPDM_BR), custo PAM CIF tabela 7, marca PAM.
begin;
insert into public.categorias (nome) select 'ANEL TRAVA INTERNA (JTI)'
 where not exists (select 1 from public.categorias where nome = 'ANEL TRAVA INTERNA (JTI)');
create temp table novos (sap text, dn int, qtd numeric) on commit drop;
insert into novos values ('300675', 100, 9), ('300676', 150, 4), ('300677', 200, 5), ('351604', 250, 3), ('324866', 500, 2);
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, aliquota_ipi, estoque_minimo)
select n.sap, n.sap, 'ANEL DE TRAVA INTERNA JTI DN ' || n.dn, 'UN', c.id, n.dn, i.ipi, 5
  from novos n join public.categorias c on c.nome = 'ANEL TRAVA INTERNA (JTI)'
  join public.tabelas_preco_itens i on i.tabela_id = 7 and i.codigo = n.sap
 where not exists (select 1 from public.produtos p where p.codigo_sap = n.sap and p.excluido_em is null);
insert into public.custos (produto_id, marca_id, custo_com_ipi, fonte, usuario_id, origem_id)
select p.id, null, i.preco_com_ipi, 'PAM tabela CIF 001-002 (01/09/2026) — ' || i.descricao || ', cód. ' || i.codigo,
       'e7c76f8e-9885-429a-bd17-a3761c36b594', 'TABELA-7:' || i.codigo || ':UN:' || left(p.id::text, 8)
  from novos n join public.produtos p on p.codigo_sap = n.sap and p.excluido_em is null
  join public.tabelas_preco_itens i on i.tabela_id = 7 and i.codigo = n.sap
 where not exists (select 1 from public.custos_vigentes v where v.produto_id = p.id);
insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, usuario_id)
select p.id, 1, 'INICIAL', n.qtd, 'Victor 26/11/2026: ' || n.qtd || ' anéis de trava interna JTI DN ' || n.dn, 'e7c76f8e-9885-429a-bd17-a3761c36b594'
  from novos n join public.produtos p on p.codigo_sap = n.sap and p.excluido_em is null
 where not exists (select 1 from public.movimentos m where m.produto_id = p.id);
commit;
