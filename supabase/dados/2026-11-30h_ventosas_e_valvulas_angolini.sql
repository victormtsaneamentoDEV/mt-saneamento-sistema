-- JÁ APLICADO em 30/11/2026 (como o Admin, para o ajuste de saldo levar autor). Não rodar de novo.
-- Victor: "o preço das ventosas tá errado" e "essas válvulas que não têm preço, busca na tabela da Angolini".
-- Respostas dele: as ventosas VTF do estoque SÃO Angolini; usar a planilha de válvulas Angolini JAN/2023, coluna
-- "Representante 3%", SEM reajuste; Euro 25 DN 75 e ventosas A.R.I. de esgoto pelo equivalente Angolini.
--  VENTOSA VTF DN 50/80/100: PAM 1.563,68 / 2.041,87 / 2.163,35 → Angolini 150.01 / 150.045 / 150.05 = 536,78 / 866,29 / 1.036,36;
--    saldo passa de SEM MARCA para ANGOLINI (corrigir_saldo, motivo "Ventosa é Angolini") e sai o código SAP PAM
--    (não entram mais no pedido de compra PAM). DN 150 e 200 (sem saldo) seguem PAM.
--  VALVULA EURO 25 DN 75 (sem custo) → 502.02 REGISTRO GAV. BC JGS DN 75 = 535,01.
--  VENTOSA A.R.I. ESGOTO DN 50/80/100 (AppSheet 2.840 / 2.980 / 3.102) → 250.01 / 250.02 (DN 75) / 250.04 = 2.008,95 / 2.157,76 / 2.543,96.
create temp table novo(cod text, cod_ang text, preco numeric, desc_ang text, muda_marca boolean);
insert into novo values
 ('313278','150.01',536.782983,'VENTOSA TRIPLICE FUNCAO DN 50 PN10/16',true),
 ('314379','150.045',866.293329,'VENTOSA TRIPLICE FUNCAO DN 80 PN10/16',true),
 ('313272','150.05',1036.363185,'VENTOSA TRIPLICE FUNCAO DN 100 PN10/16',true),
 ('VALVULA-0143','502.02',535.011422,'REGISTRO GAV. BC JGS "CE" DN 75 NBR 14968',false),
 ('18abfb3a','250.01',2008.950174,'VENTOSA C/FLANGE DN 50 P/ ESGOTO',false),
 ('e2b00b53','250.02',2157.761298,'VENTOSA C/FLANGE DN 75 P/ ESGOTO (usada para a DN 80)',false),
 ('0d5edca5','250.04',2543.961596,'VENTOSA C/FLANGE DN 100 P/ ESGOTO',false);
insert into custos (produto_id, marca_id, custo_com_ipi, fonte, origem_id, usuario_id)
select p.id, null, round(n.preco, 4),
       format('ANGOLINI planilha válvulas JAN/2023 (Representante 3%%), cód. %s — %s (Victor, 30/11/2026)', n.cod_ang, n.desc_ang),
       format('ANG-VALV-2023-01:%s:%s', n.cod_ang, left(p.id::text, 8)), auth.uid()
from novo n join produtos p on p.codigo = n.cod and p.ativo and p.excluido_em is null
on conflict (origem_id) do nothing;
-- (saldo SEM MARCA → ANGOLINI das 3 VTF por public.corrigir_saldo, e: update produtos set codigo_sap = null where codigo in ('313278','314379','313272');)
