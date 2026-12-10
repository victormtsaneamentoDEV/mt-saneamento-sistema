-- JÁ APLICADO em 10/12/2026 (Victor: "pode fazer tudo" — captação automática da Prospecção).
-- Primeira rodada: os órgãos dos editais de ferro fundido já na tela de Licitações viram compradores na Prospecção
-- (origem PNCP_COMPRADOR). Repetir não duplica (CNPJ único; cada edital entra uma vez em captacao_registros).
select public.registrar_captacao('{}'::jsonb);
