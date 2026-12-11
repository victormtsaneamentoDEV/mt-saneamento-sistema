-- JÁ APLICADO em 02/12/2026. Não rodar de novo.
-- 1) Victor: "colocar por padrão despesas em 5%" → configuracoes.resultado_liquido.despesas 0,10 → 0,05 (vale para os
--    orçamentos que não têm "Despesas da empresa (%)" próprio; os já feitos não são recalculados em massa).
-- 2) Orçamento HRC (id 502, nº 6), pedido do Marco: preço = custo × 1,60 nas válvulas/ventosas, × 1,55 nas conexões
--    (luvas, JDTA, tês, extremidades, reduções, curvas, flanges, tampões, Gibault) e × 1,50 nos tubos (fabricados).
--    Só o multiplicador do item muda (como "Editar valor"): multiplicador = fator × (1 − encargos); o "começo" fica
--    guardado em multiplicador_antes_ajuste ("Voltar ao começo" desfaz). O orçamento já estava com frete 0% e despesas
--    0% (alterado na tela às 13h42). Total R$ 249.066 (antes da tela) / R$ 174.427 → R$ 183.653.
begin;
update public.configuracoes set valor = jsonb_set(valor, '{despesas}', '0.05') where chave = 'resultado_liquido';
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
create temp table f on commit drop as
select id, case when descricao ~ '^(TUBO T)' then 1.50
                when descricao ~* '^(V[AÁ]L|VALVULA|RSGV|VBW|VENTOSA|VAL-RET)' then 1.60 else 1.55 end fator
from public.orcamento_itens where orcamento_id = 502;
update public.orcamento_itens i set multiplicador_antes_ajuste = coalesce(i.multiplicador_antes_ajuste, i.multiplicador),
       multiplicador = round(f.fator * (1 - i.encargos), 10)
from f where f.id = i.id;
commit;
