-- JÁ APLICADO em 02/12/2026. Não rodar de novo.
-- Revisão do orçamento HRC (id 502, nº 6) pedida pelo Victor (02/12/2026, "deixe o mais redondo possível sem erros"):
--  it.1  LUVA JM DN 300: estoque CLCRJM_SP R$ 748,30 (só o corpo, sem pintura) → PAM LCRJM 300 311 (E334540-01) R$ 1.493,90.
--  it.9  JUNÇÃO YFF_SP → YFF.10/16 150 150 pintada (312452).   it.24 CURVA-PÉ CP90FF_SP 80 → CP90FF.10/16/25/40 80 (305447).
--  it.32 TÊ FF 150×50 SP (estoque) → TFF.10/16 150 50 pintado (312202). "SP = sem pintura, custo fica baixo".
--  it.7  VÁLVULA DE RETENÇÃO DE PÉ COM CRIVO DN 150: custo R$ 1.600 (Victor), sem IPI (antes PAM VR_VPCRIVO R$ 1.479,42).
--  it.29 VENTOSA SIMPLES FUNÇÃO DN 50: custo R$ 260 (Victor), sem IPI (antes PAM VSCF R$ 799,53, mais cara que a tríplice).
--  it.31 TAMPÃO PAMREX 800 (não temos) → "TAMPÃO ART DN 800 CL D400", VENDA R$ 3.200 (custo = 3.200 ÷ 1,55, sem IPI).
--  it.23 TAMPÃO TD5 DN 100: sem IPI (custo = preço sem IPI da PAM).  "o tampão não tem IPI".
--  it.39–41 DeFoFo (lançados à mão pelo Victor): sem IPI; descrição como no pedido do cliente ("… PVC DEFOFO …");
--        "PVC DEFOFO" entra na lista sem IPI de venda (configuracoes.resultado_liquido.sem_ipi); o tubo DeFoFo passa a
--        margem de DeFoFo (1,60, antes caía como tubo 1,50).
--  Sem versão pintada na PAM (ficaram): extremidade flange-bolsa DN 150 (só SP/XP) e flange avulso DN 80 (só SP).
--  Itens trocados recebem a margem do grupo de novo (mt.aplicar_margem).
begin;
update public.configuracoes
   set valor = jsonb_set(valor, '{sem_ipi}', (valor -> 'sem_ipi') || '["PVC DEFOFO"]'::jsonb)
 where chave = 'resultado_liquido' and not (valor -> 'sem_ipi') ? 'PVC DEFOFO';
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
select set_config('mt.aplicar_margem', '1', true);

create temp table tab (ordem int, cod text) on commit drop;
insert into tab values (1,'E334540-01'),(9,'312452'),(24,'305447'),(32,'312202');
update public.orcamento_itens i set origem = 'TABELA', marca = 'PAM', produto_id = null, codigo_fornecedor = v.codigo,
       descricao = v.descricao, custo_com_ipi = v.preco_com_ipi, aliquota_ipi = coalesce(v.ipi, 0.0325)
  from tab join public.precos_vigentes v on v.marca = 'PAM' and v.modalidade = 'CIF' and v.codigo = tab.cod
 where i.orcamento_id = 502 and i.ordem = tab.ordem;

update public.orcamento_itens set origem = 'AVULSO', marca = null, codigo_fornecedor = null, produto_id = null,
       descricao = 'VÁLVULA DE RETENÇÃO DE PÉ COM CRIVO DN 150', custo_com_ipi = 1600, aliquota_ipi = 0
 where orcamento_id = 502 and ordem = 7;
update public.orcamento_itens set origem = 'AVULSO', marca = null, codigo_fornecedor = null, produto_id = null,
       descricao = 'VENTOSA SIMPLES FUNÇÃO DN 50', custo_com_ipi = 260, aliquota_ipi = 0
 where orcamento_id = 502 and ordem = 29;
update public.orcamento_itens set origem = 'AVULSO', marca = null, codigo_fornecedor = null, produto_id = null,
       descricao = 'TAMPÃO ART DN 800 CL D400', custo_com_ipi = round(3200 / 1.55, 4), aliquota_ipi = 0
 where orcamento_id = 502 and ordem = 31;
update public.orcamento_itens set custo_com_ipi = round(custo_com_ipi / (1 + aliquota_ipi), 4), aliquota_ipi = 0
 where orcamento_id = 502 and ordem = 23 and aliquota_ipi > 0;
update public.orcamento_itens set aliquota_ipi = 0,
       descricao = case ordem when 39 then 'CURVA PVC DEFOFO 90° DN 150 PB JE'
                              when 40 then 'CURVA PVC DEFOFO 45° DN 150 PB JE'
                              else 'TUBO PVC DEFOFO DN 150 JEI 12 PN 1 MPA (BARRA 6 M)' end
 where orcamento_id = 502 and ordem in (39, 40, 41);
select set_config('mt.aplicar_margem', '', true);
commit;

-- Depois (mesmo dia): lista "sem IPI" de venda completada com o que a tabela PAM já traz sem IPI — VENTOSA, RSGV, VBW,
-- VAL-RET, VÁL-EURO/VÁL_EURO (regra: válvulas sem IPI). No 502 o preço ficou igual (margem por grupo; só o Resultado muda).
begin;
update public.configuracoes set valor = jsonb_set(valor, '{sem_ipi}', (valor -> 'sem_ipi') || '["VENTOSA","RSGV","VBW","VAL-RET","VÁL-EURO","VÁL_EURO"]'::jsonb)
 where chave = 'resultado_liquido' and not (valor -> 'sem_ipi') ? 'VENTOSA';
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
select set_config('mt.manter_preco', '1', true);
update public.orcamento_itens set encargos = encargos where orcamento_id = 502;
select set_config('mt.manter_preco', '', true);
commit;
