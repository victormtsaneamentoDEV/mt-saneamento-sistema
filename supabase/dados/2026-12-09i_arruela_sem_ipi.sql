-- JÁ APLICADO em 09/12/2026 (Victor: "as arruelas não têm IPI"; migração 84 zera o IPI da arruela nos itens novos).
-- Orçamentos abertos do Victor (nº 8 Ganem = id 532 e id 433): IPI da arruela → 0, mantendo o preço de venda.
-- Os abertos de outros vendedores (ids 153 e 527) ficaram como estavam; se alguém mexer no item, o gatilho zera.
begin;
select set_config('mt.manter_preco', '1', true);
update orcamento_itens set aliquota_ipi = 0
 where orcamento_id in (532, 433) and descricao ~* '^\s*arruela' and aliquota_ipi > 0;
select set_config('mt.manter_preco', '', true);
commit;
