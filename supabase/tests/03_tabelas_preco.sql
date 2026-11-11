-- Fase 3: tabelas de preço (importação, vigente, diferenças, histórico, permissões).
\set ON_ERROR_STOP 1
\set QUIET 1
create or replace function pg_temp.checar(ok boolean, msg text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'FALHOU: %', msg; end if;
  raise notice 'ok - %', msg;
end $$;

set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';  -- admin (só o Admin importa tabela — migração 24)
select importar_tabela_preco(
  '{"marca":"PAM","modalidade":"CIF","emitida_em":"2026-04-10","registro":"001-001"}',
  '[{"codigo":"A1","descricao":"TUBO K9 100","unidade":"M","ipi":0.0325,"preco_sem_ipi":100,"preco_com_ipi":103.25},
    {"codigo":"B2","descricao":"CURVA 90 100","unidade":"UN","ipi":0.0325,"preco_sem_ipi":200,"preco_com_ipi":206.5},
    {"codigo":"C3","descricao":"VÁLVULA SAI DE LINHA","unidade":"UN","ipi":0,"preco_sem_ipi":50,"preco_com_ipi":50}]');
select importar_tabela_preco(
  '{"marca":"PAM","modalidade":"CIF","emitida_em":"2026-09-01","registro":"001-002"}',
  '[{"codigo":"A1","descricao":"TUBO K9 100","unidade":"M","ipi":0.0325,"preco_sem_ipi":110,"preco_com_ipi":113.575},
    {"codigo":"B2","descricao":"CURVA 90 100","unidade":"UN","ipi":0.0325,"preco_sem_ipi":200,"preco_com_ipi":206.5},
    {"codigo":"D4","descricao":"JUNTA NOVA","unidade":"UN","ipi":0.0325,"preco_sem_ipi":10,"preco_com_ipi":10.325}]');
select importar_tabela_preco(
  '{"marca":"PAM","modalidade":"FOB","emitida_em":"2026-09-01","registro":"001-001"}',
  '[{"codigo":"A1","descricao":"TUBO K9 100","unidade":"M","ipi":0.0325,"preco_sem_ipi":95,"preco_com_ipi":98.0875}]');

select pg_temp.checar((select count(*) = 3 and sum(itens) = 7 from tabelas_preco), 'admin importa tabelas (contagem de itens gravada)');
select pg_temp.checar((select count(*) = 4 from precos_vigentes), 'vigente = só a tabela mais recente de cada modalidade (3 CIF + 1 FOB)');
select pg_temp.checar((select preco_com_ipi = 113.575 from precos_vigentes where codigo = 'A1' and modalidade = 'CIF'), 'preço vigente CIF é o de 01/09');
select pg_temp.checar((select count(*) = 0 from precos_vigentes where codigo = 'C3'), 'item que saiu da tabela não fica vigente');
select pg_temp.checar((select string_agg(situacao || ':' || codigo, ',' order by codigo) = 'ALTERADO:A1,REMOVIDO:C3,NOVO:D4'
                       from diferencas_tabela((select id from tabelas_preco where registro = '001-002'))), 'diferenças: alterado, removido e novo (igual não aparece)');
select pg_temp.checar((select variacao = 10.00 from diferencas_tabela((select id from tabelas_preco where registro = '001-002')) where codigo = 'A1'),
  'variação em % (+10%)');
select pg_temp.checar((select count(*) = 0 from diferencas_tabela((select id from tabelas_preco where emitida_em = '2026-04-10'))),
  'primeira tabela não tem com o que comparar');
select pg_temp.checar((select count(*) = 3 from historico_preco('A1')), 'histórico de preço do código (2 CIF + 1 FOB)');
select pg_temp.checar((select count(*) = 1 from buscar_precos('tubo k9', 'CIF')), 'busca de preço vigente por palavras');
select pg_temp.checar((select count(*) = 2 from buscar_precos('tubo')), 'busca de preço sem filtro traz CIF e FOB');
do $$ begin
  begin
    perform importar_tabela_preco('{"marca":"PAM","modalidade":"CIF","emitida_em":"2026-09-01","registro":"001-002"}',
                                  '[{"codigo":"X","descricao":"x","unidade":"UN","ipi":0,"preco_sem_ipi":1,"preco_com_ipi":1}]');
    raise exception 'FALHOU: importou duas vezes';
  exception when unique_violation then raise notice 'ok - a mesma tabela não é importada duas vezes';
  end;
  begin
    perform importar_tabela_preco('{"marca":"ZZZ","modalidade":"CIF","emitida_em":"2026-09-01"}',
                                  '[{"codigo":"X","descricao":"x","unidade":"UN","ipi":0,"preco_sem_ipi":1,"preco_com_ipi":1}]');
    raise exception 'FALHOU: marca desconhecida';
  exception when invalid_parameter_value then raise notice 'ok - fornecedor desconhecido é recusado';
  end;
  begin
    perform importar_tabela_preco('{"marca":"PAM","modalidade":"CIF","emitida_em":"2027-01-01"}',
                                  '[{"codigo":"X","descricao":"x","unidade":"UN","ipi":0,"preco_sem_ipi":1,"preco_com_ipi":1},
                                    {"codigo":"Y","descricao":"y","unidade":"UN","ipi":0,"preco_sem_ipi":-1,"preco_com_ipi":1}]');
    raise exception 'FALHOU: preço negativo';
  exception when check_violation then raise notice 'ok - importação é tudo ou nada (preço negativo cancela)';
  end;
end $$;
select pg_temp.checar((select count(*) = 0 from tabelas_preco where emitida_em = '2027-01-01'), 'nada da importação com erro ficou gravado');
reset role;
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';  -- vendas
do $$ begin
  begin
    perform importar_tabela_preco('{"marca":"PAM","modalidade":"CIF","emitida_em":"2027-03-01"}',
                                  '[{"codigo":"X","descricao":"x","unidade":"UN","ipi":0,"preco_sem_ipi":1,"preco_com_ipi":1}]');
    raise exception 'FALHOU: vendas importou tabela';
  exception when insufficient_privilege then raise notice 'ok - vendas NÃO importa tabela (só o Admin)';
  end;
end $$;
delete from tabelas_preco where registro = '001-001' and modalidade = 'FOB';
select pg_temp.checar((select count(*) = 3 from tabelas_preco), 'vendas não apaga tabela (só Admin)');
reset role;

set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000c';  -- estoque
select pg_temp.checar((select count(*) = 0 from precos_vigentes) and (select count(*) = 0 from tabelas_preco), 'estoque NÃO vê preços de fornecedor');
do $$ begin
  begin
    perform importar_tabela_preco('{"marca":"PAM","modalidade":"CIF","emitida_em":"2027-02-01"}',
                                  '[{"codigo":"X","descricao":"x","unidade":"UN","ipi":0,"preco_sem_ipi":1,"preco_com_ipi":1}]');
    raise exception 'FALHOU: estoque importou';
  exception when insufficient_privilege then raise notice 'ok - estoque não importa tabela';
  end;
end $$;
reset role;

set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';  -- admin
delete from tabelas_preco where modalidade = 'FOB';
select pg_temp.checar((select count(*) = 2 from tabelas_preco) and (select count(*) = 6 from tabelas_preco_itens), 'admin apaga tabela importada errada (itens juntos)');
reset role;

-- Resumo das diferenças (migração 7)
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select pg_temp.checar((select r ->> 'alterados' = '1' and r ->> 'subiram' = '1' and r ->> 'novos' = '1' and r ->> 'removidos' = '1'
                              and (r ->> 'media')::numeric = 10 and (r ->> 'tem_anterior')::boolean
                       from resumo_diferencas_tabela((select id from tabelas_preco where registro = '001-002')) r), 'resumo das diferenças calculado no banco');
select pg_temp.checar((select not (r ->> 'tem_anterior')::boolean from resumo_diferencas_tabela((select id from tabelas_preco where emitida_em = '2026-04-10')) r),
  'resumo sabe quando não há tabela anterior');
reset role;
