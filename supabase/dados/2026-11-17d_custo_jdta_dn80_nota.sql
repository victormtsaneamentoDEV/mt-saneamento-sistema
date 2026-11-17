-- JÁ APLICADO em 17/11/2026 (1 custo). Não rodar de novo.
-- Custo da JDTA DN 80 PN 10/16 (335955) pela nota de compra da PAM que o Victor mandou: 20 peças a R$ 618,94 + IPI 3,25%
-- = R$ 639,06 com IPI. A nota veio com o código 335956 (que é a DN 100), mas o Victor confirmou que é DN 80.
-- O custo anterior (tabela PAM CIF 01/09/2026, R$ 700,25) fica no histórico.
begin;
insert into public.custos (produto_id, marca_id, custo_com_ipi, fonte, usuario_id, origem_id)
select p.id, null, 639.0556, 'NF de compra PAM (20 peças a R$ 618,94 + IPI 3,25%), 17/11/2026', 'e7c76f8e-9885-429a-bd17-a3761c36b594',
       'NF-PAM-20261117:335955:' || left(p.id::text, 8)
  from public.produtos p
 where p.codigo = '335955' and p.excluido_em is null
   and not exists (select 1 from public.custos_vigentes c where c.produto_id = p.id and c.marca_id is null and c.custo_com_ipi = 639.0556);
select p.codigo, p.descricao, (select json_agg(c.custo_com_ipi) from public.custos_vigentes c where c.produto_id = p.id) custo,
       (select valor_unitario from public.estoque_valorizado e where e.id = p.id) valor_estoque
  from public.produtos p where p.codigo = '335955';
commit;
