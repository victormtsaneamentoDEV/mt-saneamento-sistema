-- JÁ APLICADO em 17/11/2026 (12 licitações removidas). Não rodar de novo.
-- Victor: "tem coisa buscando ar condicionado nas licitações". Filtro corrigido (K7 do ar-condicionado cassete, ventosa
-- de suporte de antena, serviços de leitura/impressora/ligações, motobomba de adutora, cavalete/lacre de hidrômetro);
-- as 12 que não passam no filtro novo saem da lista.
begin;
delete from public.licitacoes where id in (5, 9, 10, 20, 21, 22, 24, 27, 28, 40, 30, 34)
  and status = 'NOVA';
select count(*) as ficaram from public.licitacoes;
commit;
