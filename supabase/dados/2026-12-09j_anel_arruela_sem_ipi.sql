-- JÁ APLICADO em 09/12/2026 (Victor: "deixa todos sem IPI" — anéis, como as arruelas; migração 85).
-- 1) Orçamentos em aberto (rascunho/enviado, versão atual), de todos os vendedores: anel/arruela com IPI → 0,
--    mantendo o preço de venda (o multiplicador é refeito para dar o mesmo preço). 35 linhas, nenhum preço mudou.
-- 2) Cadastro: 44 produtos anel/arruela com IPI 5,2% → 0.
begin;
create temp table a as select i.id, i.preco_com_ipi from orcamento_itens i join orcamentos o on o.id = i.orcamento_id
 where o.atual and o.status in ('RASCUNHO', 'ENVIADO') and i.descricao ~* '^\s*(anel|arruela)' and i.aliquota_ipi > 0;
update orcamento_itens set aliquota_ipi = 0 where id in (select id from a);
update orcamento_itens i
   set multiplicador = round((a.preco_com_ipi - coalesce(i.custo_jti, 0) - coalesce(i.custo_jte, 0) - 0.001) * (1 - i.encargos)
                             / (i.custo_com_ipi * (1 - i.desconto)), 8)
  from a, orcamentos o
 where a.id = i.id and o.id = i.orcamento_id and o.encargos_no_preco and i.custo_com_ipi > 0 and i.preco_com_ipi <> a.preco_com_ipi;
update produtos set aliquota_ipi = 0 where descricao ~* '^\s*(anel|arruela)' and coalesce(aliquota_ipi, 0) > 0;
commit;
