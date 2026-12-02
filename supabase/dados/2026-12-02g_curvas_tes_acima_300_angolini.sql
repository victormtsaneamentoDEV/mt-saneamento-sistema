-- JÁ APLICADO em 02/12/2026. Não rodar de novo.
-- Victor: "curva, tê e redução de DN até 300 pegar custo da tabela da PAM atual, acima de 300 Angolini" + "já pode alterar
-- nos orçamentos atuais". Orçamentos abertos (versão atual, RASCUNHO/ENVIADO) com curva/tê/redução > DN 300 vindos da PAM
-- passaram para a Angolini (custo sem IPI, IPI 0; o texto entre parênteses da descrição foi mantido):
--   225 (nº 2): it.1 C45FF 600 → 34.14; it.3 C90FF 900 → 27.17; it.7 TÊ FFF 900×200 → 129.99
--   433 (nº 1): it.2 C90FF 900 → 27.17; it.11 TFF 900×200 → 129.99
-- Sem equivalente na Angolini (ficaram PAM): curva 45° FF DN 900 e tê FF 900×900 (225 it.2/it.8; 433 it.1/it.12).
-- Os de DN ≤ 300 já estavam com PAM (nenhum Angolini ≤ 300 em orçamento aberto). 478 e 480 já eram Angolini.
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
create temp table m (orc bigint, ordem int, cod text) on commit drop;
insert into m values (225,1,'34.14'),(225,3,'27.17'),(225,7,'129.99'),(433,2,'27.17'),(433,11,'129.99');
update public.orcamento_itens i set origem = 'TABELA', marca = 'ANGOLINI', codigo_fornecedor = v.codigo,
  descricao = v.descricao || coalesce(' ' || substring(i.descricao from '(\(.*\))\s*$'), ''),
  custo_com_ipi = v.preco_sem_ipi, aliquota_ipi = 0
from m join public.precos_vigentes v on v.marca = 'ANGOLINI' and v.codigo = m.cod
where i.orcamento_id = m.orc and i.ordem = m.ordem;
commit;
