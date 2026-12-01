-- JÁ APLICADO em 01/12/2026. Não rodar de novo.
-- Victor: "o nome desses itens não é junta gibault, é colar tomada" → saída 3/4" (respondeu "Todos 3/4\"").
-- Os COLAR TOMADA FFD DN … X 3/4" já existiam (cadastro com custo, nunca lançados): a contagem (2026-12-01d) passou para
-- eles na marca ANGOLINI e os 8 GIBAULT-* criados por engano foram zerados (AJUSTE_SAIDA), marcados excluídos/inativos e
-- a categoria JUNTA GIBAULT apagada. Saldos: DN 50=104, 75=51, 80=194, 100=68, 150=242, 200=57, 250=6, 300=6.
begin;
select set_config('request.jwt.claims', '{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}', true);
set local role authenticated;
with q(dn, n) as (values (50, 104), (75, 51), (80, 194), (100, 68), (150, 242), (200, 57), (250, 6), (300, 6))
select c.descricao, public.corrigir_saldo(c.id, jsonb_build_array(jsonb_build_object('marca_id', 2, 'saldo', q.n)),
         'Contagem: ' || c.descricao || ' = ' || q.n || ' peças (Victor, 01/12/2026; lançado antes por engano como JUNTA GIBAULT)'),
       public.corrigir_saldo(g.id, '[{"marca_id":2,"saldo":0}]', 'Cadastro errado: é COLAR TOMADA FFD 3/4" (Victor, 01/12/2026); saldo passado para ' || c.codigo)
from q join produtos c on c.descricao = 'COLAR TOMADA FFD DN ' || q.dn || ' X 3/4"' and c.excluido_em is null
join produtos g on g.codigo = 'GIBAULT-' || lpad(q.dn::text, 3, '0');
reset role;
update produtos set ativo = false, excluido_em = now(), categoria_id = (select id from categorias where nome = 'COLAR TOMADA'),
  descricao = descricao || ' (CADASTRO ERRADO — é COLAR TOMADA FFD 3/4")' where codigo like 'GIBAULT-%';
delete from categorias where nome = 'JUNTA GIBAULT';
commit;
