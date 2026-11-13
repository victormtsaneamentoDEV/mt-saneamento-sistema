-- Tubos Angolini acima de DN 700: multiplicador padrão passa de 1,2 para 1,6 (Victor, 13/11/2026).
update public.configuracoes set valor = '1.6'::jsonb where chave = 'multiplicador_tubo_angolini';
select chave, valor from public.configuracoes where chave = 'multiplicador_tubo_angolini';
