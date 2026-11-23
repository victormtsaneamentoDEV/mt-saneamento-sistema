-- JÁ APLICADO em 23/11/2026. Não rodar de novo.
-- Victor: "usa a placa de redução" — REDUÇÃO FLANGEADA CONCENTRICA PN 10/16 200X75 com o preço da Angolini
-- PLACA DE REDUCAO FD FF10 DN 200 X 75 (cód. 101.16), tabela FOB 01/09/2026 (id 12), sem IPI.
begin;
insert into public.custos (produto_id, marca_id, custo_com_ipi, fonte, usuario_id, origem_id)
select p.id, null, round(i.preco_sem_ipi, 4), 'ANGOLINI tabela FOB (01/09/2026), sem IPI — ' || i.descricao || ', cód. ' || i.codigo,
       'e7c76f8e-9885-429a-bd17-a3761c36b594', 'TABELA-12:' || i.codigo || ':' || left(p.id::text, 8)
  from public.produtos p join public.tabelas_preco_itens i on i.tabela_id = 12 and i.codigo = '101.16'
 where p.codigo = '1c82ff11' and p.excluido_em is null
   and not exists (select 1 from public.custos_vigentes v where v.produto_id = p.id);
select p.descricao, p.em_revisao, v.custo_com_ipi from public.produtos p
  join public.custos_vigentes v on v.produto_id = p.id where p.codigo = '1c82ff11';
commit;
