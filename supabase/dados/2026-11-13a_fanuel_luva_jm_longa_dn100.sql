-- Tabela Fanuel 2026: inclui a Luva de correr JM longa DN 100 (R$ 804,08).
-- No PDF ela aparece como "DN 700" entre o DN 80 e o DN 125 (erro de digitação da tabela).
-- Só para o banco que já recebeu o script 2026-11-12d com 608 itens.
begin;
insert into public.tabelas_preco_itens (tabela_id, codigo, grupo, descricao, unidade, ipi, preco_sem_ipi, preco_com_ipi)
select t.id, 'FAN26-0609', 'LUVA', 'LUVA DE CORRER JM LONGA DN 100', 'UN', 0, 804.08, 804.08
from public.tabelas_preco t join public.marcas m on m.id = t.marca_id
where m.nome = 'FANUEL' and t.registro = '2026'
  and not exists (select 1 from public.tabelas_preco_itens i where i.tabela_id = t.id and i.codigo = 'FAN26-0609');
update public.tabelas_preco t set itens = (select count(*) from public.tabelas_preco_itens i where i.tabela_id = t.id)
from public.marcas m where m.id = t.marca_id and m.nome = 'FANUEL' and t.registro = '2026';
commit;
