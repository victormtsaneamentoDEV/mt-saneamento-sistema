-- JÁ APLICADO em 30/11/2026 (Victor escolheu: empresa sem IE = NÃO contribuinte). Não rodar de novo.
-- Os 564 clientes "não informado": 33 com IE → contribuinte; 531 sem IE / CPF / órgão público → não contribuinte
-- (125 fora de MT: o DIFAL passa a entrar nos orçamentos NOVOS). Quem já estava marcado não mudou.
-- Orçamentos já feitos não mudam (regra de 27/11/2026).
update clientes set contribuinte_icms = public.contribuinte_pela_ie(ie, documento, razao_social)
 where contribuinte_icms is null and excluido_em is null;
