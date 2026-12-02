-- JÁ APLICADO em 02/12/2026. Não rodar de novo.
-- Victor: os orçamentos foram marcados "Enviado" só por baixar o PDF para conferir → voltar para rascunho:
-- HRC nº 6 (502) e Valle nº 4–9 (511–516, do Victor Araujo).
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
update public.orcamentos set status = 'RASCUNHO' where id in (502,511,512,513,514,515,516) and status = 'ENVIADO' and atual;
commit;
