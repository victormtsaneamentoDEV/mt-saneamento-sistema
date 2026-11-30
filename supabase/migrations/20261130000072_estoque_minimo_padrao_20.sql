-- Estoque mínimo padrão de produto novo passa de 5 para 20 (Victor, 30/11/2026: "os novos já entram com 20").
-- Os 719 existentes com 5 foram trocados em supabase/dados/2026-11-30d_minimo_5_para_20.sql.
alter table public.produtos alter column estoque_minimo set default 20;
update public.configuracoes set valor = '20' where chave = 'estoque_minimo_padrao';
