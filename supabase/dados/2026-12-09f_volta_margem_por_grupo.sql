-- JÁ APLICADO em 09/12/2026.
-- Victor, 09/12/2026: "deixa isso meio que guardado para quando virar o ano. Vamos usar do jeito que estávamos fazendo
-- antes" (margens e impostos). Orçamento novo volta a nascer com a margem por grupo e a meta de lucro volta a 10%.
-- O modelo de 20% de lucro líquido fica guardado em configuracoes.modelo_2027 para ligar na virada do ano.
begin;
insert into public.configuracoes (chave, valor, descricao) values
  ('modelo_2027', '{"margem_padrao_ativa": false, "meta_lucro": 0.2}',
   'Guardado para 2027 (Victor, 09/12/2026): orçamento novo com preço pela conta de 20% de lucro líquido. Para ligar: margem_padrao.ativa = false e resultado_liquido.meta_lucro = 0,2.')
on conflict (chave) do update set valor = excluded.valor, descricao = excluded.descricao;
update public.configuracoes set valor = jsonb_set(valor, '{ativa}', 'true') where chave = 'margem_padrao';
update public.configuracoes set valor = jsonb_set(valor, '{meta_lucro}', '0.1') where chave = 'resultado_liquido';
commit;
