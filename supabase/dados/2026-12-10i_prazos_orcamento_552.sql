-- JÁ APLICADO em 10/12/2026: prazos de entrega do orçamento id 552 (nº 14, RC-02 Novo Gama).
-- Victor: PAM com estoque e tubos fabricados = 10 dias; Angolini = 30; curvas C/ JTE DN 450 (itens 7 e 9) = 60.
-- Resultado: 75 itens → 10, 7 → 30, 2 → 60; PAM sem estoque suficiente ficou 15.
with e as (select * from estoque_itens_orcamento(552)),
n as (select i.id, case when i.ordem in (7,9) then '60' when i.marca='ANGOLINI' then '30'
  when i.origem in ('FABRICADO','ESTOQUE') then '10'
  when i.marca='PAM' and e.disponivel>=i.quantidade then '10' else i.entrega end v
  from orcamento_itens i left join e on e.item_id=i.id where i.orcamento_id=552)
update orcamento_itens o set entrega=n.v from n where n.id=o.id and o.entrega is distinct from n.v;

-- JÁ APLICADO em 10/12/2026 (Victor: "coloca 10 dias nos itens q tem estoque a parte"): PAM com estoque parcial → 10
-- (itens 1, 8, 10 e 44).
with e as (select * from estoque_itens_orcamento(552))
update orcamento_itens o set entrega='10' from e where e.item_id=o.id and o.orcamento_id=552 and o.marca='PAM'
  and o.entrega='15' and e.disponivel>0 and e.disponivel<o.quantidade;

-- JÁ APLICADO em 10/12/2026: dados do e-mail da cotação no cabeçalho do orçamento 552.
update orcamentos set contato='MARCELO WENDEL (EL SHADDAY REPRESENTAÇÕES)', celular='(61) 98468-6095',
  entrega_local='OBRA NOVO GAMA - GO (SANEAGO)' where id=552;
