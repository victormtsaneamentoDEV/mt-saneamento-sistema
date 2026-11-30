-- JÁ APLICADO em 30/11/2026. Não rodar de novo.
-- Victor: tampões Koru voltam a "600" (DN 600, classe D400; alguém tinha trocado para 400).
update public.produtos set descricao = replace(descricao, ' 400', ' 600')
 where excluido_em is null and descricao in ('TAMPÃO KORU PAM ÁGUA 400', 'TAMPÃO KORU PAM ESGOTO 400');
