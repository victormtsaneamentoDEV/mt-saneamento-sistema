-- JÁ APLICADO em 02/12/2026. Não rodar de novo.
-- Victor: "sim, passa os outros orçamentos para a margem por grupo". Todos os orçamentos abertos (versão atual, RASCUNHO
-- ou ENVIADO) que ainda não estavam na margem por grupo (24) passaram: margem_por_grupo = true e cada item com preço =
-- custo × fator do grupo (válvulas 1,60; conexões 1,55; tubos 1,50; DeFoFo 1,60) — com encargos no preço o
-- multiplicador vira fator × (1 − encargos); sem encargos (153, 471, 473) vira o próprio fator. O multiplicador de antes
-- ficou em multiplicador_antes_ajuste ("Voltar ao começo" desfaz). Inclui os 2 ENVIADOS (469 e 471).
-- Totais (antes → depois): 153 4.594.724 → 4.779.021 | 225 648.703 → 565.714 | 265 98.140 → 88.748 | 340 10.616 → 9.673 |
-- 433 795.792 → 695.063 | 459 26.296 → 22.261 | 469 1.298 → 1.046 | 471 34.320 → 35.810 | 472 1.293 → 1.164 |
-- 473 968 → 601 | 474 654.548 → 671.181 | 475 25.084 → 21.074 | 476 55.209 → 45.968 | 478 531.924 → 443.117 |
-- 480 575.299 → 477.520 | 482 198.493 → 170.391 | 483 1.429.980 → 1.507.614 | 484 112.915 → 97.204 | 489 1.002 → 897 |
-- 493 566 → 508 | 495 5.934 → 5.370 | 492, 494, 496 sem itens.
begin;
create temp table alvo on commit drop as
select id, encargos_no_preco from public.orcamentos where atual and status in ('RASCUNHO','ENVIADO') and not margem_por_grupo;
update public.orcamentos set margem_por_grupo = true where id in (select id from alvo);
update public.orcamento_itens i set multiplicador_antes_ajuste = coalesce(i.multiplicador_antes_ajuste, i.multiplicador),
  multiplicador = round(public.fator_margem_item(i.descricao, (select valor from public.configuracoes where chave = 'margem_padrao'))
                        * case when a.encargos_no_preco then 1 - i.encargos else 1 end, 10)
from alvo a where a.id = i.orcamento_id;
commit;
