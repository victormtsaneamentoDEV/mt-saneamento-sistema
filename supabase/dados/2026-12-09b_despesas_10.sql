-- JÁ APLICADO em 09/12/2026. Não rodar de novo.
-- Despesas da empresa de volta a 10% como padrão (Victor, 09/12/2026: "pode colocar despesas 10% padrão de novo";
-- estava 5% desde 02/12/2026). Orçamento com despesas próprias (despesas_pct) não muda.
update public.configuracoes set valor = jsonb_set(valor, '{despesas}', '0.1') where chave = 'resultado_liquido';
