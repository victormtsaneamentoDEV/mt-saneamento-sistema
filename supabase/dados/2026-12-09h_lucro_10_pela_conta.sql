-- JÁ APLICADO em 09/12/2026.
-- Victor, 09/12/2026: "o valor líquido nosso tem que ser 10%, aí a gente trabalha em cima disso dando desconto ou
-- removendo o frete se for FOB". Orçamento NOVO volta a sair da conta (custo + impostos + frete + despesas 10% +
-- comissão + DIFAL + lucro 10%), sem a margem por grupo: FOB tira o frete e o preço baixa. meta_lucro segue 0,1.
-- Exemplo (entrega em MT): curva C90FF.10/16 100 CIF R$ 461 / FOB R$ 391; gaveta R23FC DN 200 CIF R$ 2.513 / FOB R$ 2.148.
-- Os orçamentos já feitos ficam como estão.
begin;
update public.configuracoes set valor = jsonb_set(valor, '{ativa}', 'false') where chave = 'margem_padrao';
commit;
