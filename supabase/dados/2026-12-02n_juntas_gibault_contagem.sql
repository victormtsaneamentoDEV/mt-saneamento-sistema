-- JÁ APLICADO em 02/12/2026. Não rodar de novo.
-- Victor (02/12/2026): contagem de hoje, folha "JUNTA GIBAULT" — é a junta Gibault de verdade (não o colar tomada de
-- 01/12). Leitura confirmada com o Victor (DN riscados: 4ª linha = 200, 6ª linha = 250):
--   50 = 55 | 75 = 29+15 = 44 | 80 = 2 | 100 = 29+18+1 = 48 | 150 = 29+1+25 = 55 (dois números riscados ignorados)
--   200 = 8+16 + 8 = 32 | 250 = 15+6 = 21 | 300 = 9+5 = 14 | 350 = 12
-- Categoria JUNTA GIBAULT + 9 produtos novos (códigos JGIBAULT-…; os GIBAULT-* de 01/12 continuam excluídos), UN, sem IPI
-- (Fanuel não tem IPI), mínimo 20. Custo = tabela Fanuel 2026 "JUNTA GIBAULT P/ TUBO FF/DEFOFO DN …" (custo cheio; o 7%
-- é desconto de compra). Saldo SEM MARCA (marca não informada) por corrigir_saldo → AJUSTE_ENTRADA.
begin;
insert into public.categorias (nome) select 'JUNTA GIBAULT' where not exists (select 1 from public.categorias where nome = 'JUNTA GIBAULT');
create temp table q (dn int, n int) on commit drop;
insert into q values (50,55),(75,44),(80,2),(100,48),(150,55),(200,32),(250,21),(300,14),(350,12);
insert into public.produtos (codigo, categoria_id, descricao, unidade, tipo, dn, aliquota_ipi)
select 'JGIBAULT-' || lpad(q.dn::text, 3, '0'), (select id from public.categorias where nome = 'JUNTA GIBAULT'),
       'JUNTA GIBAULT DN ' || q.dn, 'UN', 'JUNTA GIBAULT', q.dn, 0
from q where not exists (select 1 from public.produtos p where p.codigo = 'JGIBAULT-' || lpad(q.dn::text, 3, '0'));
insert into public.custos (produto_id, marca_id, custo_com_ipi, fonte, origem_id)
select p.id, null, v.preco_sem_ipi, 'FANUEL 2026 — ' || v.descricao || ' (custo cheio; 7% é desconto de compra)', 'FANUEL26:' || v.codigo || ':' || p.codigo
from q join public.produtos p on p.codigo = 'JGIBAULT-' || lpad(q.dn::text, 3, '0')
join public.precos_vigentes v on v.marca = 'FANUEL' and v.descricao = 'JUNTA GIBAULT P/ TUBO FF/DEFOFO DN ' || q.dn
on conflict (origem_id) do nothing;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
select p.descricao, public.corrigir_saldo(p.id, jsonb_build_array(jsonb_build_object('marca_id', 5, 'saldo', q.n)),
         'Contagem: ' || p.descricao || ' = ' || q.n || ' peças (Victor, 02/12/2026)')
from q join public.produtos p on p.codigo = 'JGIBAULT-' || lpad(q.dn::text, 3, '0');
commit;
