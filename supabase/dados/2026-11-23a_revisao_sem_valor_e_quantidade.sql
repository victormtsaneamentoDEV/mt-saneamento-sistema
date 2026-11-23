-- JÁ APLICADO em 23/11/2026. Não rodar de novo.
-- Victor: "tira do estoque os que estão nos 48 sem quantidade; deixe só os que já foram corrigidos (Ultra PEAD 150x180,
-- C22 400)". (1) Itens em revisão de saldo que já receberam lançamento saem da revisão (C22 FF DN 400 +2 e Ultra PEAD
-- 150x180 +20, recontagem de 23/11). (2) Dos 48 sem valor, os sem quantidade (nenhum movimento ou saldo 0) vão para a
-- revisão "Sem valor e sem quantidade" (fora do estoque, em Pendências). Os sem valor COM saldo continuam no estoque.
begin;
select public.reavaliar_revisao(id) from public.produtos where em_revisao and ativo;
-- Ultra PEAD 150x180: revisão era de DN/descrição; o Victor confirmou que já foi corrigido.
update public.produtos set em_revisao = false, obs_revisao = null where codigo = '351715' and em_revisao;
update public.produtos p set em_revisao = true, obs_revisao = 'Sem valor e sem quantidade: achar o custo e contar.'
  from public.estoque_valorizado e
 where e.id = p.id and p.ativo and not p.em_revisao and e.valor_unitario is null and coalesce(e.saldo, 0) = 0;
select json_build_object(
  'em_revisao', (select json_agg(descricao order by descricao) from public.produtos where em_revisao and ativo),
  'lista_estoque', (select count(*) from public.buscar_estoque()),
  'sem_valor_tab', (select count(*) from public.buscar_estoque(filtro => 'SEM_VALOR')),
  'revisao_tab', (select count(*) from public.buscar_estoque(filtro => 'REVISAO'))) r;
commit;
