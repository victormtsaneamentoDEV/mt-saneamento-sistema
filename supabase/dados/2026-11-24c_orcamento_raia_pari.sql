-- JÁ APLICADO em 24/11/2026. Não rodar de novo.
-- Orçamento E. L. RAIA ENGENHARIA (cliente 3368) — ETA PARI (planilha "RELAÇÃO DAS PEÇAS EM FoFo"), vendedor VICTOR ARAUJO
-- (Victor: "no nome do Paulo Araujo"; Paulo não tem login → VICTOR ARAUJO, confirmado). Itens iguais somados.
-- Fontes: E = estoque (custo PAM CIF), P = tabela PAM CIF vigente, A = Angolini FOB 01/09/2026 sem IPI (conexão DN 400),
-- M = tubo PAM por metro (barras × 6), F = tubo fabricado (custo calculado com packages/regras/src/tubos.ts, PAM CIF).
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"6dabab07-cf65-4d0a-8c21-423e05429596","role":"authenticated"}',true);
create temp table spec (ord int, tipo text, chave text, qtd numeric, custo numeric) on commit drop;
insert into spec values (1,'E','e16ff736',17,null),(2,'E','87b73bb3',208,null),(3,'A','23.11',3,null),(4,'A','27.11',4,null),(5,'A','32.11',1,null),(6,'E','335961',2,null),(7,'A','125.40',1,null),(8,'A','129.45',1,null),(9,'F','TUBO TFP.10 400 1200',1,2257.0558),(10,'F','TUBO TFP.10 400 1080',1,2129.8645),(11,'F','TUBO TFP.10 400 850',2,1886.0812),(12,'F','TUBO TFP.10 400 1000',1,2045.0703),(13,'F','TUBO TFL.10 400 2714',2,4741.9287),(14,'F','TUBO TFL.10 400 1105',2,3036.5056),(15,'P','E350448-01',1,null),(16,'P','E350448-02',2,null),(17,'E','3fcc109d',40,null),(18,'E','2544fc23',524,null),(19,'E','E334188-06',1,null),(20,'E','341723',4,null),(21,'E','334192',8,null),(22,'E','335958',8,null),(23,'E','342010',7,null),(24,'E','325750',20,null),(25,'F','TUBO TFP.10 200 250',8,609.9963),(26,'F','TUBO TFP.10 200 880',2,898.1672),(27,'F','TUBO TFP.10 200 940',6,925.612),(28,'F','TUBO TFL.10 200 1500',2,1572.4067),(29,'F','TUBO TFL.10 200 1000',2,1343.6997),(30,'P','E338351-02',8,null),(31,'E','b24a64d6',8,null),(32,'E','351710',8,null),(33,'E','336682',6,null),(34,'E','E334186-06',1,null),(35,'E','336685',2,null),(36,'E','341724',1,null),(37,'E','333901',10,null),(38,'E','334190',4,null),(39,'E','335959',2,null),(40,'P','311288',6,null),(41,'E','312208',8,null),(42,'E','336688',4,null),(43,'E','337113',3,null),(44,'F','TUBO TFP.10/16 150 700',2,669.8688),(45,'F','TUBO TFP.10/16 150 800',2,706.8581),(46,'F','TUBO TFP.10 250 700',2,1008.207),(47,'F','TUBO TFP.10 250 1150',3,1286.1973),(48,'F','TUBO TFP.10 250 5130',2,3744.8668),(49,'F','TUBO TFP.10 250 1240',1,1341.7953),(50,'M','E343986-02',186,null),(51,'P','E338350-02',8,null),(52,'P','E338353-02',2,null),(53,'E','6d2f2420',42,null),(54,'P','306467',4,null),(55,'E','335957',8,null),(56,'E','327102',2,null),(57,'F','TUBO TFP.10/16 150 3650',2,1761.0521),(58,'F','TUBO TFL.10/16 150 1170',4,1149.6623),(59,'F','TUBO TFL.10/16 150 560',2,924.0278),(60,'F','TUBO TFP.10/16 150 1910',1,1117.4389),(61,'E','344277',4,null),(62,'P','311278',2,null),(63,'E','325749',2,null),(64,'F','TUBO TFJGS.10/16 150 2700',2,1462.1541),(65,'F','TUBO TFL.10/16 150 700',2,975.8128);
create temp table novo on commit drop as select public.criar_orcamento(3368) id;
update public.orcamentos set obra = 'ETA PARI' where id = (select id from novo);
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
