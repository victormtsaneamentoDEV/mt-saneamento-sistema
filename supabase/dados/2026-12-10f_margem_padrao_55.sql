-- JÁ APLICADO em 10/12/2026: margem padrão do orçamento novo 60% → 55% (Victor: "deixa a margem padrao 55%").
-- Orçamentos já feitos não mudam.
update public.configuracoes set valor = jsonb_set(valor, '{unica}', '1.55'), atualizado_em = now()
 where chave = 'margem_padrao';
