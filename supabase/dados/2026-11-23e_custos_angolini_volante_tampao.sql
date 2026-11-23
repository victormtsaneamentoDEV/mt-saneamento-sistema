-- JÁ APLICADO em 23/11/2026. Não rodar de novo.
-- Victor: "pode gravar os preços da angolini e do volante. e os preço dos tampao é 390".
-- Angolini: tabela FOB 01/09/2026 (id 12), preço SEM IPI (Angolini sem IPI, como no orçamento).
-- Volante 65/85 = PAM VOL_R23GTW_R08 80 (337088), tabela CIF id 7. Tampões Koru 600: R$ 390,00 (valor do Victor).
begin;
create temp table a (cod text, tab_cod text) on commit drop;
insert into a values ('EXTREMI-0520','41.01'),('TEFF-0431','129.01'),('TEJGS-0465','125.12'),('TEJGS-0468','125.16'),
  ('TEJGS-0472','125.22'),('TEJGS-0463','125.83'),('TEJGSF-0497','125.295'),('JUNTAME-0542','81.16'),('f1bef2f8','109.28');
insert into public.custos (produto_id, marca_id, custo_com_ipi, fonte, usuario_id, origem_id)
select p.id, null, round(i.preco_sem_ipi, 4), 'ANGOLINI tabela FOB (01/09/2026), sem IPI — ' || i.descricao || ', cód. ' || i.codigo,
       'e7c76f8e-9885-429a-bd17-a3761c36b594', 'TABELA-12:' || i.codigo || ':' || left(p.id::text, 8)
  from a join public.produtos p on p.codigo = a.cod and p.excluido_em is null
  join public.tabelas_preco_itens i on i.tabela_id = 12 and i.codigo = a.tab_cod
 where not exists (select 1 from public.custos_vigentes v where v.produto_id = p.id);

update public.produtos set codigo_sap = '337088' where codigo = '6399a7a5' and codigo_sap is null;
insert into public.custos (produto_id, marca_id, custo_com_ipi, fonte, usuario_id, origem_id)
select p.id, null, i.preco_com_ipi, 'PAM tabela CIF 001-002 (01/09/2026) — ' || i.descricao || ', cód. ' || i.codigo,
       'e7c76f8e-9885-429a-bd17-a3761c36b594', 'TABELA-7:' || i.codigo || ':' || left(p.id::text, 8)
  from public.produtos p join public.tabelas_preco_itens i on i.tabela_id = 7 and i.codigo = p.codigo_sap
 where p.codigo_sap = '337088' and p.descricao = 'VOLANTE DN 65/85' and p.excluido_em is null
   and not exists (select 1 from public.custos_vigentes v where v.produto_id = p.id);

insert into public.custos (produto_id, marca_id, custo_com_ipi, fonte, usuario_id, origem_id)
select p.id, null, 390, 'Valor informado pelo Victor (23/11/2026)', 'e7c76f8e-9885-429a-bd17-a3761c36b594',
       'VICTOR-TAMPAO-390:' || left(p.id::text, 8)
  from public.produtos p where p.codigo_sap in ('338377','338368','338365') and p.excluido_em is null;

select json_agg(x) from (select p.codigo, p.descricao, p.em_revisao, v.custo_com_ipi custo
  from public.produtos p join public.custos_vigentes v on v.produto_id = p.id and v.marca_id is null
 where p.codigo in (select cod from a) or p.descricao = 'VOLANTE DN 65/85' or p.codigo_sap in ('338377','338368','338365','337088')) x;
commit;
