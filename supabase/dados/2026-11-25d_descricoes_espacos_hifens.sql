-- JÁ APLICADO em 25/11/2026. Não rodar de novo.
-- Victor: "encontre os erros de espaço, caracteres nos itens e arrume" → aprovou os grupos 1 a 5 (sem acentos):
-- hífen solto antes do DN / nas reduções, "C 11" → "C11", "DN150" → "DN 150", "250X 200" → "250X200", '". ' → '"',
-- TRIPICE → TRÍPLICE, espaços duplos. Só produtos ATIVOS (inativos/placeholder ficam como estão). Só muda o texto.
begin;
create temp table nova on commit drop as
select id, descricao antes,
 regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(
   descricao, '\s*-\s*DN', ' DN', 'g'),
   '(CONCENTRICA|EXCÊNTRICA|ESGOTO)\s*-\s*', '\1 ', 'g'),
   '(PN [0-9/]+)\s*-\s*(\d)', '\1 \2', 'g'),
   'DN(\d)', 'DN \1', 'g'),
   '(\d)X (\d)', '\1X\2', 'g'),
   '"\.', '"', 'g'),
   '^CURVA C (\d)', 'CURVA C\1'),
   '\s{2,}', ' ', 'g') depois
  from public.produtos where excluido_em is null and ativo;
update nova set depois = replace(depois, 'TRIPICE', 'TRÍPLICE');
delete from nova where depois = antes;
update public.produtos p set descricao = n.depois from nova n where n.id = p.id;
commit;
