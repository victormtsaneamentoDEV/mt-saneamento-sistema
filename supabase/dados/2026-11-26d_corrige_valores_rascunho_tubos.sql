-- JÁ APLICADO em 26/11/2026. Não rodar de novo.
-- Victor corrigiu os totais das linhas do rascunho 27 (tubos PAM): água 200 = 23.524,02; água 300 = 51.116,40;
-- esgoto 100 = 66.454,20; 150 = 95.989,32; 200 = 40.139,40; 300 = 35.287,09. Custo/m = total ÷ metros (4 casas);
-- desconto do item = 1 − custo ÷ tabela PAM CIF (tabela 7). Água 150 e 600 ficam como estavam.
begin;
create temp table cor (ordem int, total numeric) on commit drop;
insert into cor values (2, 23524.02), (4, 51116.40), (6, 66454.20), (7, 95989.32), (8, 40139.40), (9, 35287.09);
update public.compra_itens i
   set custo_com_ipi = round(cor.total / i.quantidade, 4),
       desconto = round(1 - round(cor.total / i.quantidade, 4) / t.preco_com_ipi, 8)
  from cor, public.produtos p, public.tabelas_preco_itens t
 where i.compra_id = 27 and i.ordem = cor.ordem and p.id = i.produto_id and t.tabela_id = 7 and t.codigo = p.codigo_sap
   and exists (select 1 from public.compras c where c.id = 27 and c.status = 'RASCUNHO');
commit;
