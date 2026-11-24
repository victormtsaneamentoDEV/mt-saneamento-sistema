-- JÁ APLICADO em 24/11/2026. Não rodar de novo.
-- Orçamento E. L. RAIA ENGENHARIA (cliente 3368) — ETA IMIGRANTES (planilha "RELAÇÃO DAS PEÇAS EM FoFo"), vendedor VICTOR ARAUJO
-- (Victor: "no nome do Paulo Araujo"; Paulo não tem login → VICTOR ARAUJO, confirmado). Itens iguais somados.
-- Fontes: E = estoque (custo PAM CIF), P = tabela PAM CIF vigente, A = Angolini FOB 01/09/2026 sem IPI (conexão DN 400),
-- M = tubo PAM por metro (barras × 6), F = tubo fabricado (custo calculado com packages/regras/src/tubos.ts, PAM CIF).
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"6dabab07-cf65-4d0a-8c21-423e05429596","role":"authenticated"}',true);
create temp table spec (ord int, tipo text, chave text, qtd numeric, custo numeric) on commit drop;
insert into spec values (1,'E','e16ff736',15,null),(2,'E','87b73bb3',176,null),(3,'A','23.11',3,null),(4,'A','27.11',4,null),(5,'A','32.11',1,null),(6,'A','43.11',2,null),(7,'E','335961',2,null),(8,'A','125.40',1,null),(9,'A','129.45',1,null),(10,'F','TUBO TFP.10 400 1000',1,2045.0703),(11,'F','TUBO TFP.10 400 1900',1,2999.0049),(12,'F','TUBO TFP.10 400 2550',1,3687.9577),(13,'P','E350448-01',1,null),(14,'P','E350448-02',2,null),(15,'E','3fcc109d',48,null),(16,'E','2544fc23',572,null),(17,'P','E305320-07',8,null),(18,'E','E334188-06',1,null),(19,'E','341723',2,null),(20,'E','334192',8,null),(21,'E','335958',8,null),(22,'E','342010',7,null),(23,'E','325750',20,null),(24,'F','TUBO TFP.10 200 400',8,678.6084),(25,'F','TUBO TFP.10 200 880',2,898.1672),(26,'F','TUBO TFP.10 200 940',7,925.612),(27,'F','TUBO TFL.10 200 1500',2,1572.4067),(28,'F','TUBO TFL.10 200 1000',2,1343.6997),(29,'P','E338351-02',8,null),(30,'E','b24a64d6',8,null),(31,'E','351710',5,null),(32,'E','336682',8,null),(33,'E','E334186-06',3,null),(34,'E','333901',10,null),(35,'E','334190',4,null),(36,'E','306412',2,null),(37,'E','335959',2,null),(38,'P','311288',7,null),(39,'E','312208',6,null),(40,'E','336688',3,null),(41,'E','337113',2,null),(42,'F','TUBO TFP.10/16 150 750',2,688.3634),(43,'F','TUBO TFP.10/16 150 800',2,706.8581),(44,'F','TUBO TFP.10 250 900',2,1131.7582),(45,'F','TUBO TFP.10 250 1000',2,1193.5338),(46,'F','TUBO TFP.10 250 5130',2,3744.8668),(47,'F','TUBO TFP.10 250 1240',1,1341.7953),(48,'P','E338350-02',9,null),(49,'P','E338353-02',2,null),(50,'E','6d2f2420',42,null),(51,'P','306467',4,null),(52,'E','335957',6,null),(53,'E','327102',2,null),(54,'F','TUBO TFP.10/16 150 3650',2,1761.0521),(55,'F','TUBO TFL.10/16 150 1170',4,1149.6623),(56,'F','TUBO TFL.10/16 150 560',2,924.0278),(57,'F','TUBO TFP.10/16 150 1910',1,1117.4389),(58,'E','344277',4,null),(59,'E','336685',3,null),(60,'E','E335337-07',1,null),(61,'M','E343986-02',144,null),(62,'P','311278',2,null),(63,'E','325749',2,null),(64,'F','TUBO TFJGS.10/16 150 2700',1,1462.1541),(65,'F','TUBO TFJGS.10/16 150 4100',1,1980.0038),(66,'F','TUBO TFL.10/16 150 700',2,975.8128),(67,'E','306405',1,null);
create temp table novo on commit drop as select public.criar_orcamento(3368) id;
update public.orcamentos set obra = 'ETA IMIGRANTES' where id = (select id from novo);
insert into public.orcamento_itens (orcamento_id, ordem, origem, marca, codigo_fornecedor, produto_id, descricao, material, aplicacao,
                                    unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi, entrega)
select (select id from novo), s.ord, x.origem, x.marca, x.codigo, x.produto_id, x.descricao,
       case when x.descricao ~ '^ANEL' then 'BOR' when x.descricao ~ '^PARAFUSO' then 'AÇO'
            when x.descricao ~ '^(TOCO|TUBO TF)' then 'FF' else 'FFD' end,
       'ÁGUA', x.unidade, s.qtd, x.custo, x.ipi, 1, 0, x.entrega
  from spec s
  cross join lateral (
    select 'ESTOQUE' origem, null::text marca, p.codigo, p.id produto_id, e.descricao, e.unidade, e.valor_unitario custo,
           coalesce(p.aliquota_ipi, 0.0325) ipi, case when e.saldo >= s.qtd then 'IMEDIATO' else '15' end entrega
      from public.produtos p join public.estoque_valorizado e on e.id = p.id
     where s.tipo = 'E' and p.codigo = s.chave and p.excluido_em is null
    union all
    select 'TABELA', v.marca, v.codigo, null, v.descricao, case when v.unidade = 'M' then 'M' else 'UN' end,
           case when v.marca = 'ANGOLINI' then v.preco_sem_ipi else v.preco_com_ipi end,
           case when v.marca = 'ANGOLINI' then 0 else coalesce(v.ipi, 0.0325) end, '15'
      from public.precos_vigentes v
     where s.tipo in ('P','M','A') and v.codigo = s.chave
       and v.marca = case when s.tipo = 'A' then 'ANGOLINI' else 'PAM' end and (s.tipo = 'A' or v.modalidade = 'CIF')
    union all
    select 'FABRICADO', 'MT', null, null, s.chave, 'UN', s.custo, 0.0325, '15' where s.tipo = 'F'
  ) x;
select json_build_object('orcamento', (select row_to_json(o) from (select numero, versao, obra, vendedor_id, cliente_nome from public.orcamentos where id = (select id from novo)) o),
  'itens_spec', (select count(*) from spec), 'itens', (select count(*) from public.orcamento_itens where orcamento_id = (select id from novo)),
  'total', (select sum(quantidade * preco_com_ipi) from public.orcamento_itens where orcamento_id = (select id from novo)),
  'custo', (select sum(quantidade * custo_com_ipi) from public.orcamento_itens where orcamento_id = (select id from novo))) r;
commit;
