-- JÁ APLICADO em 17/11/2026.
-- Pedido de compra 032/2026 à PAM (planilha do Victor) registrado a caminho, 17/11/2026. Victor: "sim, compramos SP"
-- e "cadastrar como novos". 71 itens casados por tipo+DN passam a usar o código SAP da versão SP (o código do
-- produto acompanha, gatilho da migração 42); 50 produtos novos com código SAP, DN, PN e custo da tabela PAM vigente;
-- compra PAM nº 032/2026 com as quantidades e o preço com 9% de desconto da planilha.
begin;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}', true);
reset role;
insert into public.categorias (nome) select 'CONTRA-FLANGE JM' where not exists (select 1 from public.categorias where nome = 'CONTRA-FLANGE JM');
insert into public.categorias (nome) select 'EXTREMIDADE FLANGE PONTA C/ ABA DE VEDAÇÃO' where not exists (select 1 from public.categorias where nome = 'EXTREMIDADE FLANGE PONTA C/ ABA DE VEDAÇÃO');
insert into public.categorias (nome) select 'FLANGE AVULSO' where not exists (select 1 from public.categorias where nome = 'FLANGE AVULSO');
insert into public.categorias (nome) select 'LUVA DE CORRER JM' where not exists (select 1 from public.categorias where nome = 'LUVA DE CORRER JM');
insert into public.categorias (nome) select 'PLACA DE REDUÇÃO' where not exists (select 1 from public.categorias where nome = 'PLACA DE REDUÇÃO');
insert into public.categorias (nome) select 'REDUÇÃO PONTA BOLSA JGS' where not exists (select 1 from public.categorias where nome = 'REDUÇÃO PONTA BOLSA JGS');
insert into public.categorias (nome) select 'TOCO' where not exists (select 1 from public.categorias where nome = 'TOCO');
insert into public.categorias (nome) select 'TOCO C/ ABA DE VEDAÇÃO' where not exists (select 1 from public.categorias where nome = 'TOCO C/ ABA DE VEDAÇÃO');
insert into public.categorias (nome) select 'TÊ FF' where not exists (select 1 from public.categorias where nome = 'TÊ FF');
set local role authenticated;
update public.produtos set codigo_sap = '318696' where id = '7c8ab70a-716d-447f-9dbe-cedef88f895f';  -- REDUÇÃO FLANGEADA CONCENTRICA- PN 10/16  -  80X50 (311280 -> RFF.10/16/25_SP 80 50)
update public.produtos set codigo_sap = '318716' where id = 'aa576328-9231-42f8-8b1e-f003448eb99a';  -- REDUÇÃO FLANGEADA CONCENTRICA- PN 10/16 -  150X100 (311288 -> RFF.10/16_SP 150 100)
update public.produtos set codigo_sap = '342091' where id = 'ab0c3413-2c53-4c77-b6b0-09437dd10147';  -- REDUÇÃO PONTA BOLSA JGS  150X80 (E305402-01 -> CRPBJGS_SP 150 80)
update public.produtos set codigo_sap = '342121' where id = '31adcbda-afa5-4956-a7f5-5483768147da';  -- REDUÇÃO PONTA BOLSA JGS  200X80 (E305406-01 -> CRPBJGS_SP 200 80)
update public.produtos set codigo_sap = '341784' where id = '1db82b30-8f50-4d4b-ac1f-e7995e13f46a';  -- REDUÇÃO PONTA BOLSA JGS  250X150 (E305404-07 -> CRPBJGS_SP 250 150)
update public.produtos set codigo_sap = '342099' where id = '8c28275e-7b8f-4e15-8502-9bf5a3fb4bab';  -- REDUÇÃO PONTA BOLSA JGS  300X150 (E305410-09 -> CRPBJGS_SP 300 150)
update public.produtos set codigo_sap = '341785' where id = '7ac01bbd-59e5-4814-b413-024163d10996';  -- REDUÇÃO PONTA BOLSA JGS  300X200 (E305408-08 -> CRPBJGS_SP 300 200)
update public.produtos set codigo_sap = '342388' where id = 'd46d8450-88bb-45b8-9302-6323977a34a6';  -- CURVA C 11 FF - DN 300 (306083 -> C11FF.10_SP 300)
update public.produtos set codigo_sap = '318672' where id = '691dbdb6-907e-409b-b15a-8b9fc6d5260a';  -- CURVA C45 FF- DN 80 (306023 -> C45FF.10/16/25/40_SP 80)
update public.produtos set codigo_sap = '318673' where id = '53be814a-8b64-4880-b7ac-6af236c7d058';  -- CURVA C45 FF- DN 100 (306031 -> C45FF.10/16_SP 100)
update public.produtos set codigo_sap = '318674' where id = '794040eb-de4a-4dc5-993b-622fae3f7ffd';  -- CURVA C45 FF- DN 150 (306043 -> C45FF.10/16_SP 150)
update public.produtos set codigo_sap = '329422' where id = '7d24fa0b-3079-4554-8c78-59dc53569672';  -- CURVA C45 JGS - DN 80 (E304677-01 -> CC45JGS_SP 80)
update public.produtos set codigo_sap = '336687' where id = '02b742e7-713b-4a0b-8371-dda0e4e2bcc8';  -- CURVA C45 JGS - DN 100 (E333899-01 -> CC45JGS_NG_SP 100)
update public.produtos set codigo_sap = '336685' where id = '9f31424d-d1af-4a1c-a139-045f32fdb653';  -- CURVA C45 JGS - DN 150 (E333805-06 -> CC45JGS_NG_SP 150)
update public.produtos set codigo_sap = '341723' where id = 'ac83031e-68e7-4a51-8aea-33dce7a7a8a8';  -- CURVA C45 JGS - DN 200 (E333862-07 -> CC45JGS_NG_SP 200)
update public.produtos set codigo_sap = '341724' where id = 'c34a282c-77af-46d0-b6ef-573d7161f4e6';  -- CURVA C45 JGS - DN 250 (E333951-02 -> CC45JGS_NG_SP 250)
update public.produtos set codigo_sap = '341725' where id = '459db83a-1ed3-4221-afbf-8fe7c770f9e7';  -- CURVA C45 JGS - DN 300 (E333977-08 -> CC45JGS_NG_SP 300)
update public.produtos set codigo_sap = '342005' where id = '27bcbbc2-fc8e-4c4c-bae4-58a4dd9112c5';  -- CURVA C45 JGS - DN 400 (E334699-01 -> CC45JGS_NG_SP 400)
update public.produtos set codigo_sap = '341721' where id = 'cbfcc73f-2b46-4343-8bef-829bd5894d74';  -- CURVA C90 JGS - DN 80 (E335381-01 -> CC90JGS_NG_SP 80)
update public.produtos set codigo_sap = '336681' where id = 'de41c72f-3511-4a4d-9e0c-82b79e588cbe';  -- CURVA C90 JGS - DN 100 (E333975-01 -> CC90JGS_NG_SP 100)
update public.produtos set codigo_sap = '336682' where id = '740725a8-12a8-436b-b881-a3898833be75';  -- CURVA C90 JGS - DN 150 (E333900-06 -> CC90JGS_NG_SP 150)
update public.produtos set codigo_sap = '342118' where id = 'c20478c5-05db-4507-9cec-f98d20fdc61c';  -- CURVA C90 FF- DN 50 (306019 -> C90FF.10/16/25_SP 50)
update public.produtos set codigo_sap = '341515' where id = '8098159a-5fba-4eb7-a4ab-467e6321850c';  -- CURVA C90 FF- DN 80 (335379 -> C90FF.10/16/25/40 SP 80)
update public.produtos set codigo_sap = '318671' where id = '13be8be8-e9a6-4c45-99f3-1156574b951f';  -- CURVA C90 FF- DN 300 (306089 -> C90FF.10_SP 300)
update public.produtos set codigo_sap = '318710' where id = 'c73ba0ee-61bc-4455-a91c-f678fdbd1df5';  -- EXTREMIDADE FLANGE BOLSA DN 80 (E304792-01 -> CEFJGS.10/16/25/40_SP 80)
update public.produtos set codigo_sap = '318709' where id = '2a8becca-9c47-4014-a7e2-ecc0eb31aa97';  -- EXTREMIDADE FLANGE BOLSA DN 100 (E304793-02 -> CEFJGS.10/16_SP 100)
update public.produtos set codigo_sap = '341871' where id = '44f246cb-61e2-44ee-896c-8b78988a6503';  -- EXTREMIDADE FLANGE BOLSA DN 150 (E333864-09 -> CEFJGS_NG.10/16_SP 150)
update public.produtos set codigo_sap = '318707' where id = '57390eaa-93b0-45bf-8a17-29579c3da1c5';  -- EXTREMIDADE FLANGE BOLSA DN 200 (E304801-16 -> CEFJGS.10_SP 200)
update public.produtos set codigo_sap = '318706' where id = 'b84b62df-2a59-4dc2-be77-137a51705655';  -- EXTREMIDADE FLANGE BOLSA DN 250 (E304804-11 -> CEFJGS.10_SP 250)
update public.produtos set codigo_sap = '342184' where id = '82938826-e2d0-4149-b9d3-e4dccc6a1911';  -- EXTREMIDADE FLANGE BOLSA DN 300 (E304809-15 -> CEFJGS.10_SP 300)
update public.produtos set codigo_sap = '342474' where id = '139a6acc-c2a3-4b4d-bf38-542f330c24f3';  -- EXTREMIDADE FLANGE PONTA C/ ABA DE VEDAÇÃO DN 100 (306343 -> EFPAV.10/16_SP 100)
update public.produtos set codigo_sap = '342502' where id = '685b439b-fc90-4c57-8ee3-91f7bd7f9223';  -- TOCO DN 50 L=250 MM (311862 -> TOF.10/16/25_SP 50 250)
update public.produtos set codigo_sap = '325751' where id = '457db537-b008-49f6-9e00-f39e2d60e4d1';  -- TOCO DN 80 L=250 MM (311866 -> TOF.10/16/25/40_SP 80 250)
update public.produtos set codigo_sap = '325752' where id = '884d7160-728e-44e8-9e06-5b006154ea44';  -- TOCO DN 80 L=500 MM (311864 -> TOF.10/16/25/40_SP 80 500)
update public.produtos set codigo_sap = '325977' where id = '72498ccd-42c7-4eba-a8bf-6acaadc8e880';  -- TOCO DN 100 L=250 MM (311870 -> TOF.10/16_SP 100 250)
update public.produtos set codigo_sap = '325748' where id = '86a00953-5728-41b9-b553-0c06faa0d6e7';  -- TOCO DN 100 L=500 MM (311868 -> TOF.10/16_SP 100 500)
update public.produtos set codigo_sap = '327102' where id = '9eb342b1-e192-42dc-96ae-903e4f130893';  -- TOCO DN 150 L=250 MM (311876 -> TOF.10/16_SP 150 250)
update public.produtos set codigo_sap = '325749' where id = '24467c9b-c47e-4a8f-974f-311cb72207c0';  -- TOCO DN 150 L=500 MM (311874 -> TOF.10/16_SP 150 500)
update public.produtos set codigo_sap = '342017' where id = '98a0183f-7b18-4484-aa94-94be630f6a85';  -- TOCO DN 200 L=250 MM (311882 -> TOF.10_SP 200 250)
update public.produtos set codigo_sap = '325750' where id = '6fb5b19e-93d8-45b9-8cd0-79ad36d98b06';  -- TOCO DN 200 L=500 MM (311880 -> TOF.10_SP 200 500)
update public.produtos set codigo_sap = '342503' where id = '2fc98fac-c9aa-4149-afee-e506f4d4b534';  -- TOCO DN 250 L=250 MM (311890 -> TOF.10_SP 250 250)
update public.produtos set codigo_sap = '342326' where id = '8d2ec583-ccb0-4fe8-9560-93b76d43743d';  -- TOCO DN 250 L=500 MM (311888 -> TOF.10_SP 250 500)
update public.produtos set codigo_sap = '342018' where id = 'd7c8196e-3c09-4dac-87c0-720133ec5306';  -- TOCO DN 300 L=250 MM (311898 -> TOF.10_SP 300 250)
update public.produtos set codigo_sap = '342019' where id = '7e4a0339-26f1-4b78-bc78-3019fd6d3d0e';  -- TOCO DN 300 L=500 MM (311896 -> TOF.10_SP 300 500)
update public.produtos set codigo_sap = '327113' where id = '5ff6f714-1bc8-4fcb-8814-1fc60d001462';  -- TÊ FF DN 100 X 80 (312206 -> TFF.10/16_SP 100 80)
update public.produtos set codigo_sap = '342015' where id = '14c61dd4-eb87-4419-80d9-9bb9fc6efe5b';  -- TÊ FF DN 150 X 50 (312202 -> TFF.10/16_SP 150 50)
update public.produtos set codigo_sap = '318688' where id = 'cd104c01-3e56-44f4-b9cb-a66a1d8cac0c';  -- TÊ FF DN 150 X 80 (312191 -> TFF.10/16_SP 150 80)
update public.produtos set codigo_sap = '318692' where id = 'b04647e9-ed57-498d-822b-17bddb5f6202';  -- TÊ FF DN 150 X 100 (312204 -> TFF.10/16_SP 150 100)
update public.produtos set codigo_sap = '342066' where id = '69a59c32-d3e5-4d4f-96a6-5b0ac3071361';  -- TÊ FF DN 200 X 50 (312214 -> TFF.10_SP 200 50)
update public.produtos set codigo_sap = '318693' where id = '16cc3fa4-72ac-4991-8a81-2129f4dfb945';  -- TÊ FF DN 200 X 100 (312218 -> TFF.10_SP 200 100)
update public.produtos set codigo_sap = '325755' where id = 'd3a05342-dd6f-4cbd-a8a1-895a5df1789a';  -- TÊ FF DN 200 X 150 (312216 -> TFF.10_SP 200 150)
update public.produtos set codigo_sap = '342501' where id = 'c8e8868b-e295-494c-8e4b-ae2c3fba23a9';  -- TÊ FF DN 250 X 50 (312234 -> TFF.10_SP 250 50)
update public.produtos set codigo_sap = '318694' where id = '5be377e6-ce17-477c-8e81-8044e9fce0cc';  -- TÊ FF DN 250 X 100 (312238 -> TFF.10_SP 250 100)
update public.produtos set codigo_sap = '342016' where id = 'ad35a8c7-99f5-4ec5-b64d-68cc26fd41c2';  -- TÊ FF DN 250 X 200 (312236 -> TFF.10_SP 250 200)
update public.produtos set codigo_sap = '341932' where id = '6e15748a-82bf-4a31-8ebf-fd8dafd8c80d';  -- TÊ JGS DN 80 X 80 (E305594-01 -> CTJGS_SP 80 80)
update public.produtos set codigo_sap = '342629' where id = '0c4b9272-2e73-4911-8100-b10c6d38cbf8';  -- TÊ JGS DN 100 X 80 (E305914-01 -> CTJGS_SP 100 80)
update public.produtos set codigo_sap = '342022' where id = '7f282c7b-fea1-4159-8d6f-60a7bc302350';  -- TÊ JGS DN 100 X 100 (E336805-02 -> CTJGS_NG_SP 100 100)
update public.produtos set codigo_sap = '342007' where id = '9118bd0e-e5ec-47c5-b308-18a433921352';  -- TÊ JGS DN 150 X 100 (E336693-05 -> CTJGS_NG_SP 150 100)
update public.produtos set codigo_sap = '336688' where id = 'a393dd1d-3a23-49c2-a71a-ad98bb2beeba';  -- TÊ JGS DN 150 X 150 (E333979-06 -> CTJGS_NG_SP 150 150)
update public.produtos set codigo_sap = '342010' where id = 'f9a5d871-03ad-43f6-bb7f-f565c8115c5e';  -- TÊ JGS DN 200 X 200 (E334185-06 -> CTJGS_NG_SP 200 200)
update public.produtos set codigo_sap = '341792' where id = '4f723121-1263-4b09-8c33-8f79fe8fa263';  -- TÊ JGS DN 200 X 100 (E305920-07 -> CTJGS_SP 200 100)
update public.produtos set codigo_sap = '342009' where id = 'ea4e664e-c662-47f5-ae2b-d8f9411bfe75';  -- TÊ JGS DN 200 X 150 (E305918-07 -> CTJGS_SP 200 150)
update public.produtos set codigo_sap = '337112' where id = '45ac6fc3-05de-453f-9fec-bee650c21163';  -- TÊ JGS DN 250 X 100 (E305926-05 -> CTJGS_SP 250 100)
update public.produtos set codigo_sap = '337113' where id = '938a9fe6-6418-477b-853b-91deae14272d';  -- TÊ JGS DN 250 X 250 (E305924-08 -> CTJGS_SP 250 250)
update public.produtos set codigo_sap = '337114' where id = '1359d8b1-9906-4d1b-9c98-046bad3d4541';  -- TÊ JGS DN 300 X 100 (E305938-08 -> CTJGS_SP 300 100)
update public.produtos set codigo_sap = '337116' where id = '8389444d-f4fa-49a2-81a3-7be4838eae81';  -- TÊ JGS DN 300 X 200 (E305934-06 -> CTJGS_SP 300 200)
update public.produtos set codigo_sap = '337117' where id = 'b4942332-11d0-475c-80ff-1d06f6c29dd2';  -- TÊ JGS DN 300 X 250 (E305932-06 -> CTJGS_SP 300 250)
update public.produtos set codigo_sap = '337118' where id = '7b044ba7-b854-47b8-b20d-4599e2ca0bf0';  -- TÊ JGS DN 300 X 300 (E305930-07 -> CTJGS_SP 300 300)
update public.produtos set codigo_sap = '342012' where id = 'cbe8fc50-b82f-425b-a5b3-52806473cbf6';  -- TÊ JGSF DN 150 X 150 (E305678-08 -> CTJGSF.10/16_SP 150 150)
update public.produtos set codigo_sap = '341794' where id = '1ed47dd3-74d0-44f5-8375-c2f4b5ae69d6';  -- TÊ JGSF DN 250 X 250 (E305692-02 -> CTJGSF.10_SP 250 250)
update public.produtos set codigo_sap = '342128' where id = '61d7b089-dc06-4fdc-9507-62d76e8fc4d1';  -- TÊ JGSF DN 300 X 300 (E305779-04 -> CTJGSF.10_SP 300 300)
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '342482', '342482', 'CONTRA-FLANGE JM DN 50', 'UN', id, 50, null from public.categorias where nome = 'CONTRA-FLANGE JM';  -- CONTRA-FLANGE CFJM_SP 50
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '342481', '342481', 'LUVA DE CORRER JM DN 50', 'UN', id, 50, null from public.categorias where nome = 'LUVA DE CORRER JM';  -- LUVA-DE-CORRER CLCRJM_SP 50
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '344013', '344013', 'CONTRA-FLANGE JM DN 75', 'UN', id, 75, null from public.categorias where nome = 'CONTRA-FLANGE JM';  -- CONTRA-FLANGE CFJM_SP 75
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '344012', '344012', 'LUVA DE CORRER JM DN 75', 'UN', id, 75, null from public.categorias where nome = 'LUVA DE CORRER JM';  -- LUVA-DE-CORRER CLCRJM_SP 75
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '342485', '342485', 'CONTRA-FLANGE JM DN 80', 'UN', id, 80, null from public.categorias where nome = 'CONTRA-FLANGE JM';  -- CONTRA-FLANGE CFJM_SP 80
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '342483', '342483', 'LUVA DE CORRER JM DN 80', 'UN', id, 80, null from public.categorias where nome = 'LUVA DE CORRER JM';  -- LUVA-DE-CORRER CLCRJM_SP 80
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '342101', '342101', 'CONTRA-FLANGE JM DN 100', 'UN', id, 100, null from public.categorias where nome = 'CONTRA-FLANGE JM';  -- CONTRA-FLANGE CFJM_SP 100
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '342100', '342100', 'LUVA DE CORRER JM DN 100', 'UN', id, 100, null from public.categorias where nome = 'LUVA DE CORRER JM';  -- LUVA-DE-CORRER CLCRJM_SP 100
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '342486', '342486', 'CONTRA-FLANGE JM DN 150', 'UN', id, 150, null from public.categorias where nome = 'CONTRA-FLANGE JM';  -- CONTRA-FLANGE CFJM_SP 150
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '342635', '342635', 'LUVA DE CORRER JM DN 150', 'UN', id, 150, null from public.categorias where nome = 'LUVA DE CORRER JM';  -- LUVA-DE-CORRER CLCRJM_SP 150
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '342487', '342487', 'CONTRA-FLANGE JM DN 200', 'UN', id, 200, null from public.categorias where nome = 'CONTRA-FLANGE JM';  -- CONTRA-FLANGE CFJM_SP 200
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '342636', '342636', 'LUVA DE CORRER JM DN 200', 'UN', id, 200, null from public.categorias where nome = 'LUVA DE CORRER JM';  -- LUVA-DE-CORRER CLCRJM_SP 200
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '341797', '341797', 'CONTRA-FLANGE JM DN 250', 'UN', id, 250, null from public.categorias where nome = 'CONTRA-FLANGE JM';  -- CONTRA-FLANGE CFJM_SP 250
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '341795', '341795', 'LUVA DE CORRER JM DN 250', 'UN', id, 250, null from public.categorias where nome = 'LUVA DE CORRER JM';  -- LUVA-DE-CORRER CLCRJM_SP 250
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '342176', '342176', 'CONTRA-FLANGE JM DN 300', 'UN', id, 300, null from public.categorias where nome = 'CONTRA-FLANGE JM';  -- CONTRA-FLANGE CFJM_SP 300
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '342175', '342175', 'LUVA DE CORRER JM DN 300', 'UN', id, 300, null from public.categorias where nome = 'LUVA DE CORRER JM';  -- LUVA-DE-CORRER CLCRJM_SP 300
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '342103', '342103', 'CONTRA-FLANGE JM DN 400', 'UN', id, 400, null from public.categorias where nome = 'CONTRA-FLANGE JM';  -- CONTRA-FLANGE CFJM_SP 400
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '342102', '342102', 'LUVA DE CORRER JM DN 400', 'UN', id, 400, null from public.categorias where nome = 'LUVA DE CORRER JM';  -- LUVA-DE-CORRER CLCRJM_SP 400
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '342637', '342637', 'CONTRA-FLANGE JM DN 500', 'UN', id, 500, null from public.categorias where nome = 'CONTRA-FLANGE JM';  -- CONTRA-FLANGE CFJM_SP 500
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '342490', '342490', 'LUVA DE CORRER JM DN 500', 'UN', id, 500, null from public.categorias where nome = 'LUVA DE CORRER JM';  -- LUVA-DE-CORRER CLCRJM_SP 500
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '342491', '342491', 'CONTRA-FLANGE JM DN 600', 'UN', id, 600, null from public.categorias where nome = 'CONTRA-FLANGE JM';  -- CONTRA-FLANGE CFJM_SP 600
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '342564', '342564', 'LUVA DE CORRER JM DN 600', 'UN', id, 600, null from public.categorias where nome = 'LUVA DE CORRER JM';  -- LUVA-DE-CORRER CLCRJM_SP 600
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '342572', '342572', 'CONTRA-FLANGE JM DN 700', 'UN', id, 700, null from public.categorias where nome = 'CONTRA-FLANGE JM';  -- CONTRA-FLANGE CFJM_SP 700
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '342571', '342571', 'LUVA DE CORRER JM DN 700', 'UN', id, 700, null from public.categorias where nome = 'LUVA DE CORRER JM';  -- LUVA-DE-CORRER CLCRJM_SP 700
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '342065', '342065', 'REDUÇÃO PONTA BOLSA JGS 150X100', 'UN', id, 150, null from public.categorias where nome = 'REDUÇÃO PONTA BOLSA JGS';  -- REDUÇÃO-PTA-BOL CRPBJGS_SP 150 100
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '341783', '341783', 'REDUÇÃO PONTA BOLSA JGS 200X150', 'UN', id, 200, null from public.categorias where nome = 'REDUÇÃO PONTA BOLSA JGS';  -- REDUÇÃO-PTA-BOL CRPBJGS_SP 200 150
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '342028', '342028', 'REDUÇÃO PONTA BOLSA JGS 250X200', 'UN', id, 250, null from public.categorias where nome = 'REDUÇÃO PONTA BOLSA JGS';  -- REDUÇÃO-PTA-BOL CRPBJGS_SP 250 200
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '341786', '341786', 'REDUÇÃO PONTA BOLSA JGS 300X250', 'UN', id, 300, null from public.categorias where nome = 'REDUÇÃO PONTA BOLSA JGS';  -- REDUÇÃO-PTA-BOL CRPBJGS_SP 300 250
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '306341', '306341', 'EXTREMIDADE FLANGE PONTA C/ ABA DE VEDAÇÃO DN 80', 'UN', id, 80, '10/16/25' from public.categorias where nome = 'EXTREMIDADE FLANGE PONTA C/ ABA DE VEDAÇÃO';  -- EXTRE-FL-PTA EFPAV.10/16/25 80
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '341869', '341869', 'EXTREMIDADE FLANGE PONTA C/ ABA DE VEDAÇÃO DN 150', 'UN', id, 150, '10/16' from public.categorias where nome = 'EXTREMIDADE FLANGE PONTA C/ ABA DE VEDAÇÃO';  -- EXTRE-FL-PTA EFPAV.10/16_SP 150
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '342067', '342067', 'EXTREMIDADE FLANGE PONTA C/ ABA DE VEDAÇÃO DN 200', 'UN', id, 200, '10' from public.categorias where nome = 'EXTREMIDADE FLANGE PONTA C/ ABA DE VEDAÇÃO';  -- EXTRE-FL-PTA EFPAV.10_SP 200
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '342068', '342068', 'EXTREMIDADE FLANGE PONTA C/ ABA DE VEDAÇÃO DN 250', 'UN', id, 250, '10' from public.categorias where nome = 'EXTREMIDADE FLANGE PONTA C/ ABA DE VEDAÇÃO';  -- EXTRE-FL-PTA EFPAV.10_SP 250
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '342069', '342069', 'EXTREMIDADE FLANGE PONTA C/ ABA DE VEDAÇÃO DN 300', 'UN', id, 300, '10' from public.categorias where nome = 'EXTREMIDADE FLANGE PONTA C/ ABA DE VEDAÇÃO';  -- EXTRE-FL-PTA EFPAV.10_SP 300
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '342325', '342325', 'TOCO DN 50 L=500 MM', 'UN', id, 50, '10/16/25' from public.categorias where nome = 'TOCO';  -- TOCO TOF.10/16/25_SP 50 500
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '341868', '341868', 'TOCO C/ ABA DE VEDAÇÃO DN 80', 'UN', id, 80, '10/16/25' from public.categorias where nome = 'TOCO C/ ABA DE VEDAÇÃO';  -- TOCO-ABA-VEDAÇÃO TOFAV.10/16/25_SP 80
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '346622', '346622', 'TOCO C/ ABA DE VEDAÇÃO DN 100', 'UN', id, 100, '10/16' from public.categorias where nome = 'TOCO C/ ABA DE VEDAÇÃO';  -- TOCO-ABA-VEDAÇÃO TOFAV.10/16_SP 100
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '343676', '343676', 'TOCO C/ ABA DE VEDAÇÃO DN 150', 'UN', id, 150, '10/16' from public.categorias where nome = 'TOCO C/ ABA DE VEDAÇÃO';  -- TOCO-ABA-VEDAÇÃO TOFAV.10/16_SP 150
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '311460', '311460', 'TOCO C/ ABA DE VEDAÇÃO DN 200', 'UN', id, 200, '10' from public.categorias where nome = 'TOCO C/ ABA DE VEDAÇÃO';  -- TOCO-ABA-VEDAÇÃO TOFAV.10 200
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '341874', '341874', 'TOCO C/ ABA DE VEDAÇÃO DN 250', 'UN', id, 250, '10' from public.categorias where nome = 'TOCO C/ ABA DE VEDAÇÃO';  -- TOCO-ABA-VEDAÇÃO TOFAV.10_SP 250
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '311468', '311468', 'TOCO C/ ABA DE VEDAÇÃO DN 300', 'UN', id, 300, '10' from public.categorias where nome = 'TOCO C/ ABA DE VEDAÇÃO';  -- TOCO-ABA-VEDAÇÃO TOFAV.10 300
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '341918', '341918', 'TÊ FF DN 80 X 50', 'UN', id, 80, '10/16/25' from public.categorias where nome = 'TÊ FF';  -- TÊ-FLS TFF.10/16/25_SP 80 50
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '339211', '339211', 'TÊ FF DN 100 X 50', 'UN', id, 100, '10/16' from public.categorias where nome = 'TÊ FF';  -- TÊ-FLS TFF.10/16_SP 100 50
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '318690', '318690', 'TÊ FF DN 250 X 80', 'UN', id, 250, '10' from public.categorias where nome = 'TÊ FF';  -- TÊ-FLS TFF.10_SP 250 80
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '326408', '326408', 'TÊ FF DN 300 X 80', 'UN', id, 300, '10' from public.categorias where nome = 'TÊ FF';  -- TÊ-FLS TFF.10_SP 300 80
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '325756', '325756', 'TÊ FF DN 300 X 100', 'UN', id, 300, '10' from public.categorias where nome = 'TÊ FF';  -- TÊ-FLS TFF.10_SP 300 100
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '341865', '341865', 'TÊ FF DN 300 X 200', 'UN', id, 300, '10' from public.categorias where nome = 'TÊ FF';  -- TÊ-FLS TFF.10_SP 300 200
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '310208', '310208', 'PLACA DE REDUÇÃO PN 10/16 100X50', 'UN', id, 100, '10/16' from public.categorias where nome = 'PLACA DE REDUÇÃO';  -- PLACA-DE-REDUÇÃO PR.10/16 100 50
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '337805', '337805', 'FLANGE AVULSO PN 10 DN 350 (SF)', 'UN', id, 350, '10' from public.categorias where nome = 'FLANGE AVULSO';  -- FLANGE-AVULSO FA.10_SF_SP 350
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '337782', '337782', 'FLANGE AVULSO PN 10 DN 350', 'UN', id, 350, '10' from public.categorias where nome = 'FLANGE AVULSO';  -- FLANGE-AVULSO FA.10_SP 350
insert into public.produtos (codigo, codigo_sap, descricao, unidade, categoria_id, dn, pn) select '338759', '338759', 'FLANGE AVULSO PN 10 DN 700', 'UN', id, 700, '10' from public.categorias where nome = 'FLANGE AVULSO';  -- FLANGE-AVULSO FA.10_SP 700
insert into public.custos (produto_id, custo_com_ipi, fonte, origem_id)
select p.id, round(i.preco_com_ipi, 4), format('PAM tabela CIF 001-002 (01/09/2026) — %s, cód. %s', i.descricao, i.codigo), format('PAM-CIF-20260901:%s:%s', i.codigo, left(p.id::text, 8))
  from public.produtos p join public.tabelas_preco_itens i on i.tabela_id = 7 and i.codigo = p.codigo_sap
 where p.codigo_sap in ('342482','342481','344013','344012','342485','342483','342101','342100','342486','342635','342487','342636','341797','341795','342176','342175','342103','342102','342637','342490','342491','342564','342572','342571','318696','318716','342065','342091','342121','341783','341784','342028','342099','341785','341786','342388','318672','318673','318674','329422','336687','336685','341723','341724','341725','342005','341721','336681','336682','342118','341515','318671','318710','318709','341871','318707','318706','342184','306341','342474','341869','342067','342068','342069','342502','342325','325751','325752','325977','325748','327102','325749','342017','325750','342503','342326','342018','342019','341868','346622','343676','311460','341874','311468','341918','339211','327113','342015','318688','318692','342066','318693','325755','342501','318690','318694','342016','326408','325756','341865','341932','342629','342022','342007','336688','342010','341792','342009','337112','337113','337114','337116','337117','337118','342012','341794','342128','310208','337805','337782','338759') and p.ativo
   and not exists (select 1 from public.custos_vigentes cv where cv.produto_id = p.id and cv.marca_id is null and abs(cv.custo_com_ipi - round(i.preco_com_ipi, 4)) < 0.01);
create temp table nova on commit drop as select public.criar_compra('PAM',
  (select jsonb_agg(jsonb_build_object('produto_id', p.id, 'marca_id', 1, 'quantidade', v.qtd, 'custo_com_ipi', v.preco) order by v.n)
     from (values
  (1,'342482',80,55.9799),
  (2,'342481',40,155.556),
  (3,'344013',40,53.6497),
  (4,'344012',20,194.8303),
  (5,'342485',120,48.7921),
  (6,'342483',60,173.8402),
  (7,'342101',120,59.6066),
  (8,'342100',60,193.9189),
  (9,'342486',160,72.4412),
  (10,'342635',80,270.7479),
  (11,'342487',80,102.1976),
  (12,'342636',40,339.8349),
  (13,'341797',60,153.9306),
  (14,'341795',30,506.8819),
  (15,'342176',40,181.5259),
  (16,'342175',20,680.957),
  (17,'342103',20,314.7106),
  (18,'342102',10,1420.5153),
  (19,'342637',12,536.5067),
  (20,'342490',6,1847.4957),
  (21,'342491',4,1162.8838),
  (22,'342564',2,4034.5163),
  (23,'342572',4,1993.1956),
  (24,'342571',2,7712.9712),
  (25,'318696',20,190.217),
  (26,'318716',10,296.9057),
  (27,'342065',20,221.9464),
  (28,'342091',8,235.3917),
  (29,'342121',4,281.7691),
  (30,'341783',10,311.0275),
  (31,'341784',2,431.4059),
  (32,'342028',5,388.9371),
  (33,'342099',4,505.4726),
  (34,'341785',2,518.5045),
  (35,'341786',5,552.0473),
  (36,'342388',2,934.0879),
  (37,'318672',50,192.1055),
  (38,'318673',20,283.8926),
  (39,'318674',20,368.4919),
  (40,'329422',43,159.7371),
  (41,'336687',87,169.3302),
  (42,'336685',26,213.8849),
  (43,'341723',20,340.2201),
  (44,'341724',15,452.1141),
  (45,'341725',20,744.2374),
  (46,'342005',10,1916.0283),
  (47,'341721',28,144.3469),
  (48,'336681',81,182.8319),
  (49,'336682',32,278.6122),
  (50,'342118',10,134.6317),
  (51,'341515',39,177.6079),
  (52,'318671',10,1403.2365),
  (53,'318710',20,175.4562),
  (54,'318709',20,179.4588),
  (55,'341871',20,252.0692),
  (56,'318707',3,343.6496),
  (57,'318706',7,483.214),
  (58,'342184',5,614.7451),
  (59,'306341',20,382.8768),
  (60,'342474',16,412.5204),
  (61,'341869',20,570.773),
  (62,'342067',10,793.2174),
  (63,'342068',10,1457.9009),
  (64,'342069',10,1940.9834),
  (65,'342502',20,194.9054),
  (66,'342325',30,306.5927),
  (67,'325751',12,253.845),
  (68,'325752',10,293.9742),
  (69,'325977',2,277.0055),
  (70,'325748',13,331.7263),
  (71,'327102',7,372.767),
  (72,'325749',10,489.5468),
  (73,'342017',10,528.9525),
  (74,'325750',7,627.42),
  (75,'342503',8,813.6719),
  (76,'342326',8,1006.6513),
  (77,'342018',5,988.5644),
  (78,'342019',7,1165.6931),
  (79,'341868',10,396.604),
  (80,'346622',10,376.0273),
  (81,'343676',10,550.948),
  (82,'311460',5,1373.0573),
  (83,'341874',5,1723.5658),
  (84,'311468',5,2237.3442),
  (85,'341918',20,284.8322),
  (86,'339211',20,331.1438),
  (87,'327113',10,348.3192),
  (88,'342015',6,559.5827),
  (89,'318688',10,440.9895),
  (90,'318692',20,456.1449),
  (91,'342066',10,679.5382),
  (92,'318693',10,680.863),
  (93,'325755',10,764.8328),
  (94,'342501',3,1780.053),
  (95,'318690',2,1794.1936),
  (96,'318694',1,1244.5704),
  (97,'342016',1,1362.8066),
  (98,'326408',2,2144.7115),
  (99,'325756',4,2151.1758),
  (100,'341865',4,2332.6641),
  (101,'341932',23,226.6537),
  (102,'342629',3,272.4298),
  (103,'342022',17,238.7742),
  (104,'342007',20,315.6502),
  (105,'336688',20,338.3597),
  (106,'342010',10,483.0919),
  (107,'341792',11,499.9479),
  (108,'342009',7,643.4398),
  (109,'337112',9,707.0772),
  (110,'337113',8,1037.0653),
  (111,'337114',4,973.8131),
  (112,'337116',3,1168.9816),
  (113,'337117',2,1724.1671),
  (114,'337118',7,1138.2481),
  (115,'342012',8,464.1594),
  (116,'341794',3,1119.9076),
  (117,'342128',4,1298.1732),
  (118,'310208',6,192.688),
  (119,'337805',10,460.1005),
  (120,'337782',40,471.9391),
  (121,'338759',10,3384.584)
  ) v(n, sap, qtd, preco) join public.produtos p on p.codigo_sap = v.sap and p.ativo and p.excluido_em is null),
  null, null, 'Pedido 032/2026 feito pela planilha (registrado no sistema em 17/11/2026)') id;
update public.compras set numero_pedido = 32, ano_pedido = 2026, desconto = 0.09 where id = (select id from nova);
reset role;
select (select count(*) from public.compra_itens where compra_id = (select id from nova)) itens,
       (select sum(quantidade) from public.compra_itens where compra_id = (select id from nova)) qtd,
       (select count(*) from public.produtos where codigo_sap in ('342482','342481','344013','344012','342485','342483','342101','342100','342486','342635','342487','342636','341797','341795','342176','342175','342103','342102','342637','342490','342491','342564','342572','342571','318696','318716','342065','342091','342121','341783','341784','342028','342099','341785','341786','342388','318672','318673','318674','329422','336687','336685','341723','341724','341725','342005','341721','336681','336682','342118','341515','318671','318710','318709','341871','318707','318706','342184','306341','342474','341869','342067','342068','342069','342502','342325','325751','325752','325977','325748','327102','325749','342017','325750','342503','342326','342018','342019','341868','346622','343676','311460','341874','311468','341918','339211','327113','342015','318688','318692','342066','318693','325755','342501','318690','318694','342016','326408','325756','341865','341932','342629','342022','342007','336688','342010','341792','342009','337112','337113','337114','337116','337117','337118','342012','341794','342128','310208','337805','337782','338759') and ativo) prods,
       (select count(*) from public.produtos where codigo_sap in ('342482','342481','344013','344012','342485','342483','342101','342100','342486','342635','342487','342636','341797','341795','342176','342175','342103','342102','342637','342490','342491','342564','342572','342571','318696','318716','342065','342091','342121','341783','341784','342028','342099','341785','341786','342388','318672','318673','318674','329422','336687','336685','341723','341724','341725','342005','341721','336681','336682','342118','341515','318671','318710','318709','341871','318707','318706','342184','306341','342474','341869','342067','342068','342069','342502','342325','325751','325752','325977','325748','327102','325749','342017','325750','342503','342326','342018','342019','341868','346622','343676','311460','341874','311468','341918','339211','327113','342015','318688','318692','342066','318693','325755','342501','318690','318694','342016','326408','325756','341865','341932','342629','342022','342007','336688','342010','341792','342009','337112','337113','337114','337116','337117','337118','342012','341794','342128','310208','337805','337782','338759') and ativo and codigo = codigo_sap) cod_ok;
commit;
