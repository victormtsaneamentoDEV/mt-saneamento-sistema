-- JÁ APLICADO em 16/11/2026 (9 ajustes, 92 peças no total). Não rodar de novo.
begin;
-- Diferenças da planilha de controle do Leandro (salva em 13/11/2026), aprovadas pelo Victor em 16/11/2026.
-- Só produtos sem lançamento depois da contagem; duplicados (ULTTRALINK "C", 150X85) não entram, só corrigem o apelido.
-- Curva C45 FF DN 250 fica de fora: saldo em duas marcas (PAM e SEM MARCA) e a planilha não diz a marca.
create temp table alvo (descricao text, marca text, contado numeric) on commit drop;
insert into alvo values
 ('CURVA C90 JGS - DN 100','SEM MARCA',19),
 ('CURVA C90 JGS - DN 400','PAM',5),
 ('HIDROMETRO MULTI JATO  1.1/2" 20M³','SEM MARCA',5),
 ('HIDROMETRO MULTI JATO  1" 10M³','SEM MARCA',11),
 ('ANEL ABF DN 50','SEM MARCA',40),
 ('ANEL DE JUNTA MECANICA DN 50','SEM MARCA',128),
 ('ANEL DE JUNTA MECANICA DN 200','SEM MARCA',107),
 ('ANEL DE JUNTA MECANICA DN 300','SEM MARCA',22),
 ('ANEL DE JUNTA MECANICA DN 350','SEM MARCA',16);
create temp table calc on commit drop as
select p.id pid, m.id mid, a.descricao, a.contado,
       coalesce((select s.saldo from saldos_marca s where s.produto_id=p.id and s.marca_id=m.id),0) saldo,
       (select count(*) from saldos_marca s where s.produto_id=p.id and s.marca_id<>m.id and s.saldo<>0) outras
from alvo a join produtos p on p.descricao=a.descricao and p.excluido_em is null and p.ativo join marcas m on m.nome=a.marca;
do $$ begin
  if (select count(*) from calc) <> 9 then raise exception 'esperava 9 produtos, achou %', (select count(*) from calc); end if;
  if exists (select 1 from calc where outras>0) then raise exception 'produto com saldo em outra marca'; end if;
end $$;
insert into movimentos (produto_id, marca_id, tipo, quantidade, motivo, usuario_id, grupo)
select pid, mid, case when contado>saldo then 'AJUSTE_ENTRADA' else 'AJUSTE_SAIDA' end::tipo_movimento, abs(contado-saldo),
       'Planilha do estoque: contagem do Leandro (CONTROLE DE ESTOQUE GERAL, 13/11/2026)', 'e7c76f8e-9885-429a-bd17-a3761c36b594',
       '6f1c0d2e-6a43-4c55-9b0e-160fcb11b13a'::uuid
from calc where contado<>saldo;
-- Apelidos: as linhas duplicadas da planilha passam a apontar para o cadastro certo.
update produtos set apelidos = array_append(apelidos, 'ULTRALINK::ULTTRALINK TIPO "C"') where descricao='ULTRALINK TIPO C' and excluido_em is null and not ('ULTRALINK::ULTTRALINK TIPO "C"' = any(apelidos));
update produtos set apelidos = array_remove(apelidos, 'REDUC. FF EXCENTRICA::REDUCAO FLANGEADA EXCENTRICA PN 10/16 - 150X85') where descricao='REDUÇÃO FLANGEADA EXCÊNTRICA PN 10/16 - 150X85';
update produtos set apelidos = array_append(apelidos, 'REDUC. FF EXCENTRICA::REDUCAO FLANGEADA EXCENTRICA PN 10/16 - 150X85') where descricao='REDUÇÃO FLANGEADA EXCÊNTRICA PN 10/16 - 150X80' and excluido_em is null and not ('REDUC. FF EXCENTRICA::REDUCAO FLANGEADA EXCENTRICA PN 10/16 - 150X85' = any(apelidos));

commit;
