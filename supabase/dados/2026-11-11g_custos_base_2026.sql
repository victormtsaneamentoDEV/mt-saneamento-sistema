-- Custos da planilha "BASE - 2026" (Victor, 11/11/2026) para itens que NÃO estão nas tabelas PAM.
-- Sempre custo unitário (c/ IPI). Custos antigos ficam no histórico.
--  * Parafusos (aba PARAFUSOS - MSM, "CUSTO UN"): o custo do AppSheet era ~o dobro (era preço de venda).
--  * "PARFUSO ... 16/80" (cadastro duplicado, escrito errado, sem saldo, custo R$ 6.370 = quantidade lançada como custo): desativado.
--  * Hidrômetros (aba HIDROMETROS - LAO): uni/multijato custo S/ conexão; WH completo c/ conexão = Woltman HORIZONTAL.
--  * Colar de tomada (aba COLAR TOMADA - FANUEL): cadastro novo, sem saldo; 1/2" e 3/4" = custo com 7% de desconto; 1" = coluna 1".
--  Anéis ABF continuam com o custo da CBI (decisão do Victor). Tubo fabricado continua com fator 1,05.
begin;

-- 1) Parafusos sextavados (custo da MSM).
with p(codigo, custo, modelo) as (values
  ('fc5eb8e7', 7.00, '16X80'), ('2544fc23', 13.00, '20X90'), ('8a77451b', 14.00, '20X100'),
  ('87b73bb3', 21.00, '24X110'), ('66b53a48', 27.00, '27X120'))
insert into public.custos (produto_id, custo_com_ipi, fonte, origem_id)
select x.id, p.custo, format('BASE 2026 — aba PARAFUSOS - MSM, custo un. %s (Victor, 11/11/2026)', p.modelo), format('BASE2026-MSM:%s', p.modelo)
from p join public.produtos x on x.codigo = p.codigo;

-- 2) Cadastro duplicado "PARFUSO ... 16/80": custo certo no histórico e desativado (sem saldo).
insert into public.custos (produto_id, custo_com_ipi, fonte, origem_id)
select id, 7.00, 'BASE 2026 — aba PARAFUSOS - MSM, custo un. 16X80 (corrige R$ 6.370 lançado errado)', 'BASE2026-MSM:16X80-dup'
from public.produtos where codigo = 'b3fbe0ad';
update public.produtos set ativo = false where codigo = 'b3fbe0ad'
  and not exists (select 1 from public.saldos_marca s where s.produto_id = produtos.id and s.saldo <> 0);

-- 3) Hidrômetros (LAO).
with h(codigo, custo, ref) as (values
  ('54dc6648', 89.75, 'UNIJATO 3/4" 1,5M³/H 45° s/ conexão'),
  ('2c9d9342', 89.25, 'UNIJATO 3/4" 3M³/H 45° s/ conexão'),
  ('b4416e2e', 122.50, 'MULTIJATO 3/4" 5M³/H 45° s/ conexão'),
  ('5b7aef4e', 413.00, 'MULTIJATO 1" 10M³/H s/ conexão'),
  ('0c21da80', 634.50, 'MULTIJATO 1 1/2" 20M³/H s/ conexão'),
  ('854b750e', 1530.00, 'WOLTMAN HORIZONTAL 2" 30M³/H c/ conexão'),
  ('d2e1cfdd', 2198.00, 'WOLTMAN HORIZONTAL 3" 80M³/H c/ conexão'),
  ('23d10c98', 2465.00, 'WOLTMAN HORIZONTAL 4" 120M³/H c/ conexão'))
insert into public.custos (produto_id, custo_com_ipi, fonte, origem_id)
select x.id, h.custo, format('BASE 2026 — aba HIDROMETROS - LAO: %s', h.ref), format('BASE2026-LAO:%s', x.codigo)
from h join public.produtos x on x.codigo = h.codigo;

-- 4) Colar de tomada FANUEL (cadastro novo, sem saldo, estoque mínimo 0).
insert into public.categorias (nome)
select 'COLAR TOMADA' where not exists (select 1 from public.categorias where nome = 'COLAR TOMADA');
with c(dn, c12, c34, c1) as (values
  (50, 21.45, 21.45, 23.59), (60, 23.69, 23.69, 26.06), (75, 23.80, 23.80, 26.18), (80, 24.05, 24.05, 26.45),
  (100, 27.43, 27.43, 30.17), (125, 39.38, 39.38, 43.31), (150, 43.77, 43.77, 48.14), (200, 56.48, 56.48, 62.13),
  (250, 68.11, 68.11, 74.92), (300, 103.80, 103.80, 114.18), (350, 174.90, 174.90, 192.39), (400, 180.07, 180.07, 198.07),
  (450, 352.05, 352.05, 387.26), (500, 275.05, 275.05, 302.55), (600, 401.15, 401.15, 441.26)),
s(dn, saida, custo) as (
  select dn, '1/2"', c12 from c union all select dn, '3/4"', c34 from c union all select dn, '1"', c1 from c),
novo as (
  insert into public.produtos (codigo, categoria_id, descricao, unidade, tipo, modelo, medida, dn, estoque_minimo, aliquota_ipi)
  select left(md5('COLAR TOMADA FFD DN ' || s.dn || ' X ' || s.saida), 8), (select id from public.categorias where nome = 'COLAR TOMADA'),
         format('COLAR TOMADA FFD DN %s X %s', s.dn, s.saida), 'UN', 'COLAR', 'COLAR TOMADA', format('DN %s X %s', s.dn, s.saida), s.dn, 0, 0.0325
  from s
  where not exists (select 1 from public.produtos x where x.descricao = format('COLAR TOMADA FFD DN %s X %s', s.dn, s.saida))
  returning id, dn, medida)
insert into public.custos (produto_id, custo_com_ipi, fonte, origem_id)
select novo.id, s.custo, format('BASE 2026 — aba COLAR TOMADA - FANUEL, saída %s%s', s.saida, case when s.saida = '1"' then '' else ' (com 7% de desconto)' end),
       format('BASE2026-FANUEL:DN%s:%s', s.dn, s.saida)
from novo join s on novo.medida = format('DN %s X %s', s.dn, s.saida);

select json_build_object(
  'parafusos', (select json_agg(json_build_object('desc', p.descricao, 'custo', e.valor_unitario, 'ativo', p.ativo) order by p.descricao)
                from public.produtos p left join public.estoque_valorizado e on e.id = p.id where p.descricao ~* '^PARA?FUSO SEXT'),
  'hidrometros', (select json_agg(json_build_object('desc', p.descricao, 'custo', e.valor_unitario) order by p.descricao)
                  from public.produtos p left join public.estoque_valorizado e on e.id = p.id where p.descricao ~* '^HIDROMETRO'),
  'colares', (select count(*) from public.produtos p join public.categorias k on k.id = p.categoria_id where k.nome = 'COLAR TOMADA'),
  'colar_exemplo', (select json_agg(json_build_object('desc', p.descricao, 'custo', e.valor_unitario) order by p.descricao)
                    from public.produtos p left join public.estoque_valorizado e on e.id = p.id where p.descricao like 'COLAR TOMADA FFD DN 100 %'));
commit;
