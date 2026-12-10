-- JÁ APLICADO em 10/12/2026: fundo de pobreza (FCP) por estado, lista do Victor.
-- 2% em AL, AM, BA, CE, DF, ES, GO, MA, MT, MS, MG, PB, PR, PE, PI, RN, RS, RO, RR, SE, SP, TO; RJ 4% (18% + 4%).
-- Sem FCP: AC, AP, PA, SC. RJ interno volta a 18% (o FCP de 4% fica no fcp_uf). MT não tem DIFAL (venda interna).
update configuracoes set valor = '{"AL":0.02,"AM":0.02,"BA":0.02,"CE":0.02,"DF":0.02,"ES":0.02,"GO":0.02,"MA":0.02,"MT":0.02,"MS":0.02,"MG":0.02,"PB":0.02,"PR":0.02,"PE":0.02,"PI":0.02,"RJ":0.04,"RN":0.02,"RS":0.02,"RO":0.02,"RR":0.02,"SE":0.02,"SP":0.02,"TO":0.02}'::jsonb where chave = 'fcp_uf';
update configuracoes set valor = jsonb_set(valor, '{RJ}', '0.18') where chave = 'icms_interno_uf';

-- JÁ APLICADO em 10/12/2026 (correção do Victor: "rj é 2% msm"): RJ 18% + 2% → DIFAL 8%.
update configuracoes set valor = jsonb_set(valor, '{RJ}', '0.02') where chave = 'fcp_uf';
