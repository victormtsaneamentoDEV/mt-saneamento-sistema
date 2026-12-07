-- JÁ APLICADO em 07/12/2026. Não rodar de novo.
-- Victor (07/12/2026): "conexões acima de 300 é Angolini" (antes, 02/12, só curva/tê/redução da tabela).
-- 1) Custo: toda conexão do cadastro com DN > 300 (curva, tê, extremidade flange-bolsa, luva de correr JM) que estava
--    com custo PAM passa ao preço SEM IPI da tabela Angolini vigente da mesma peça (mesmo tipo, junta e DN), sem IPI.
--    Casamento: CURVA C11/C22/C45/C90 FF → "CURVA 11'15/22'30/45'/90' (FD) FF10"; JGS → "… BB JGS";
--    TÊ FF → "TE FD FFF10"; TÊ JGS → "TE FD BBB JGS"; TÊ JGSF → "TE FD BBF JGSF"; EXTREMIDADE FLANGE BOLSA → "EXTREMIDADE FD BF";
--    LUVA DE CORRER JM → "LUVA CORRER FD JM" (não a LONGA). Sem par na Angolini: continua o custo que tinha.
--    Colar tomada (Fanuel) e flange avulso/cego não são conexão para esta regra.
-- 2) Marca: as 11 curvas acima de DN 300 com saldo na marca PAM passam o saldo para ANGOLINI (corrigir_saldo).
begin;
create temp table par on commit drop as
with ang as (
  select v.codigo, v.descricao, v.preco_sem_ipi,
    case
      when v.descricao ~ '^CURVA 11''15 BB JGS' then 'C11JGS' when v.descricao ~ '^CURVA 11''15 (FD )?FF10' then 'C11FF'
      when v.descricao ~ '^CURVA 22''30 BB JGS' then 'C22JGS' when v.descricao ~ '^CURVA 22''30 (FD )?FF10' then 'C22FF'
      when v.descricao ~ '^CURVA 45'' FD BB JGS' then 'C45JGS' when v.descricao ~ '^CURVA 45'' FD FF10' then 'C45FF'
      when v.descricao ~ '^CURVA 90'' FD BB JGS' then 'C90JGS' when v.descricao ~ '^CURVA 90'' FD FF10' then 'C90FF'
      when v.descricao ~ '^TE FD FFF10' then 'TFF' when v.descricao ~ '^TE FD BBB JGS DN' then 'TJGS'
      when v.descricao ~ '^TE FD BBF JGSF' then 'TJGSF' when v.descricao ~ '^EXTREMIDADE FD BF' then 'EFB'
      when v.descricao ~ '^LUVA CORRER FD JM DN \d+$' then 'LJM'
    end tipo,
    (regexp_match(v.descricao, 'DN\.?\s*(\d+)'))[1]::int dn1,
    (regexp_match(v.descricao, 'DN\.?\s*\d+\s*[Xx]\s*(\d+)'))[1]::int dn2
  from public.precos_vigentes v where v.marca = 'ANGOLINI' and v.descricao !~ 'PEÇAS'
), prod as (
  select p.id, p.codigo, p.descricao,
    case
      when p.descricao ~ '^CURVA C(11|22|45|90) (FF|JGS) DN' then regexp_replace(p.descricao, '^CURVA C(\d+) (FF|JGS) DN.*$', 'C\1\2')
      when p.descricao ~ '^TÊ (FF|JGS|JGSF) DN' then regexp_replace(p.descricao, '^TÊ (FF|JGSF|JGS) DN.*$', 'T\1')
      when p.descricao ~ '^EXTREMIDADE FLANGE BOLSA DN' then 'EFB'
      when p.descricao ~ '^LUVA DE CORRER JM DN' then 'LJM'
    end tipo,
    (regexp_match(p.descricao, 'DN\s*(\d+)'))[1]::int dn1,
    (regexp_match(p.descricao, 'DN\s*\d+\s*X\s*(\d+)'))[1]::int dn2
  from public.produtos p left join public.custos_vigentes c on c.produto_id = p.id and c.marca_id is null
  where p.ativo and p.excluido_em is null and p.dn > 300 and coalesce(c.fonte, '') !~ '^ANGOLINI'
)
select prod.id, prod.codigo, prod.descricao, ang.codigo cod_ang, ang.descricao desc_ang, ang.preco_sem_ipi
from prod join ang on ang.tipo = prod.tipo and ang.dn1 = prod.dn1 and coalesce(ang.dn2, 0) = coalesce(prod.dn2, 0);

insert into public.custos (produto_id, marca_id, custo_com_ipi, fonte, origem_id)
select id, null, preco_sem_ipi,
       'ANGOLINI tabela vigente, cód. ' || cod_ang || ' — ' || desc_ang || ' (sem IPI; Victor, 07/12/2026: conexão acima de DN 300)',
       'ANG-20261207:' || cod_ang || ':' || codigo
from par on conflict (origem_id) do nothing;
update public.produtos p set aliquota_ipi = 0 from par where p.id = par.id;

-- 2) As 11 curvas > DN 300 com saldo PAM → ANGOLINI.
select public.corrigir_saldo(s.produto_id,
  jsonb_build_array(jsonb_build_object('marca_id', s.marca_id, 'saldo', 0),
                    jsonb_build_object('marca_id', (select id from public.marcas where nome = 'ANGOLINI'),
                                       'saldo', s.saldo + coalesce((select a.saldo from public.saldos_marca a
                                          where a.produto_id = s.produto_id and a.marca_id = (select id from public.marcas where nome = 'ANGOLINI')), 0))),
  'Correção de marca: curva acima de DN 300 é ANGOLINI (Victor, 07/12/2026)')
from public.saldos_marca s join public.produtos p on p.id = s.produto_id
where s.marca_id = (select id from public.marcas where nome = 'PAM') and s.saldo <> 0
  and p.ativo and p.excluido_em is null and p.dn > 300 and p.descricao ~ '^CURVA ';
commit;
