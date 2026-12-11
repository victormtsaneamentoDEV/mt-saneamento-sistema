-- JÁ APLICADO em 01/12/2026. Não rodar de novo.
-- Victor (01/12/2026): contagem das juntas Gibault — "dn 50 = 104, dn 80 = 194, dn 100 = 68, dn 75 = 51, dn 150 = 242,
-- dn 200 = 57, dn 250 = 6, dn 300 = 6". Não existiam no cadastro; Victor escolheu "cadastrar item novo" (NÃO são as
-- luvas de correr JM) e marca ANGOLINI.
-- Categoria JUNTA GIBAULT + 8 produtos (UN, sem IPI como os itens Angolini, mínimo 20) e saldo por public.corrigir_saldo
-- (como o Admin) na marca ANGOLINI (id 2) → AJUSTE_ENTRADA. Custo ficou de fora: a tabela Angolini do sistema não tem
-- Gibault (só a Fanuel 2026 tem) — pendente com o Victor.
begin;
insert into categorias (nome) select 'JUNTA GIBAULT' where not exists (select 1 from categorias where nome = 'JUNTA GIBAULT');
insert into produtos (codigo, categoria_id, descricao, unidade, tipo, dn, aliquota_ipi)
select 'GIBAULT-' || lpad(d::text, 3, '0'), (select id from categorias where nome = 'JUNTA GIBAULT'),
       'JUNTA GIBAULT DN ' || d, 'UN', 'JUNTA GIBAULT', d, 0
from unnest(array[50, 75, 80, 100, 150, 200, 250, 300]) d
where not exists (select 1 from produtos p where p.codigo = 'GIBAULT-' || lpad(d::text, 3, '0'));

select set_config('request.jwt.claims', '{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}', true);
set local role authenticated;
select p.descricao, public.corrigir_saldo(p.id, jsonb_build_array(jsonb_build_object('marca_id', 2, 'saldo', q.n)),
         'Contagem: ' || p.descricao || ' = ' || q.n || ' peças (Victor, 01/12/2026)') lancamentos
from (values (50, 104), (75, 51), (80, 194), (100, 68), (150, 242), (200, 57), (250, 6), (300, 6)) q(dn, n)
join produtos p on p.codigo = 'GIBAULT-' || lpad(q.dn::text, 3, '0');
commit;
