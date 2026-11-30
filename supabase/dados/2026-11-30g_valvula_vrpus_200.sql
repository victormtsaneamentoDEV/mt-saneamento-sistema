-- JÁ APLICADO em 30/11/2026. Não rodar de novo.
-- Conferência das válvulas do estoque com a tabela PAM CIF 09/2026 (Victor: "o preço das válvulas está correto?"):
-- todas batem, menos a VRPUS DN 200 (PN 10, SAP 344278), que estava com o preço da versão PN 16 (344279, R$ 2.693,30).
-- Passa ao da PN 10: R$ 2.713,12. Sem preço na tabela: EURO 25 DN 75 (a PAM não tem R25 DN 75) e as 3 ventosas A.R.I.
insert into custos (produto_id, marca_id, custo_com_ipi, fonte, origem_id)
select p.id, null, t.preco_com_ipi,
       format('PAM tabela CIF 001-002 (01/09/2026) — %s, cód. %s (conferência das válvulas: era o da PN 16)', t.descricao, t.codigo),
       format('PAM-CIF-20260901:%s:%s', t.codigo, left(p.id::text, 8))
from produtos p join tabelas_preco_itens t on t.tabela_id = 7 and t.codigo = p.codigo_sap
where p.codigo_sap = '344278'
on conflict (origem_id) do nothing;
