-- Fase 3: Angolini água/esgoto, clientes, dados do vendedor, numeração, preço no banco, versões e permissões.
\set ON_ERROR_STOP 1
\set QUIET 1
create or replace function pg_temp.checar(ok boolean, msg text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'FALHOU: %', msg; end if;
  raise notice 'ok - %', msg;
end $$;

-- Usuário de vendas extra (para numeração por vendedor).
insert into auth.users (id, email, raw_user_meta_data) values ('00000000-0000-0000-0000-0000000000f1', 'marco@teste', '{"nome":"Marco"}');
update perfis set ativo = true, papel = 'vendas', proposta_numero_inicial = 2206 where email = 'marco@teste';

set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';  -- admin importa a tabela (só o Admin importa)

-- Angolini com preço de esgoto.
select importar_tabela_preco('{"marca":"ANGOLINI","modalidade":"FOB","emitida_em":"2026-09-01"}',
  '[{"codigo":"1.02","descricao":"ADAPTADOR FD PB JGS/PVC DN 65/DE 75","unidade":"UN","ipi":0.0325,
     "preco_sem_ipi":73.924,"preco_com_ipi":76.3265,"preco_sem_ipi_esgoto":77.6202,"preco_com_ipi_esgoto":80.1429}]');
select pg_temp.checar((select preco_com_ipi_esgoto = 80.1429 and marca = 'ANGOLINI' from precos_vigentes where codigo = '1.02'),
  'Angolini guarda preço de água e de esgoto');
select pg_temp.checar((select count(*) = 1 from buscar_precos('adaptador 65')), 'busca de preço continua funcionando');
reset role;
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';  -- vendas ("Vendedor")

-- Clientes.
insert into clientes (razao_social, documento, cidade, uf, contato) values
  ('CONSTRUTORA BRASIL INFRAESTRUTURA LTDA', '26475981000117', 'CUIABÁ', 'MT', 'Brasil Infra'),
  ('MVP ENGENHARIA', '41157888000158', 'CUIABÁ', 'MT', null);
select pg_temp.checar((select count(*) = 1 from buscar_clientes('brasil infra')), 'busca cliente por nome');
select pg_temp.checar((select count(*) = 1 from buscar_clientes('26.475.981')), 'busca cliente pelo CNPJ com pontos');
select pg_temp.checar((select count(*) = 2 from buscar_clientes('cuiaba')), 'busca cliente pela cidade (sem acento)');
do $$ begin
  begin
    insert into clientes (razao_social, documento) values ('DUPLICADO', '26475981000117');
    raise exception 'FALHOU: CNPJ duplicado';
  exception when unique_violation then raise notice 'ok - não deixa cadastrar o mesmo CNPJ duas vezes';
  end;
end $$;

-- Dados do vendedor na proposta.
select salvar_meus_dados_proposta('Victor Monteiro', '(65) 98408-6505', 'vendas3@mtsaneamento.com.br', 'MT_COMPLETO');
select pg_temp.checar((select proposta_email = 'vendas3@mtsaneamento.com.br' from perfis where id = auth.uid()), 'vendedor salva os próprios dados da proposta');
select pg_temp.checar((select count(*) >= 2 from vendedores()), 'lista de vendedores (nomes)');

-- Numeração por vendedor.
select criar_orcamento((select id from clientes where documento = '26475981000117'));
select criar_orcamento(null);
select pg_temp.checar((select array_agg(numero order by numero) = '{1,2}' from orcamentos where vendedor_id = auth.uid()), 'vendedor começa no 1 e segue a sequência');
select pg_temp.checar((select cliente_nome = 'CONSTRUTORA BRASIL INFRAESTRUTURA LTDA' and entrega_cidade = 'CUIABÁ' and multiplicador = 1.5
                       from orcamentos where numero = 1 and vendedor_id = auth.uid()), 'orçamento copia os dados do cliente e o multiplicador padrão (× 1,5)');
-- Regra ÷ 0,60 exata (proposta RIO+): 432 × 1,66666667 = 720 (não 721).
insert into orcamento_itens (orcamento_id, ordem, origem, descricao, unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi)
select id, 90, 'AVULSO', 'RSGV R23FC_GTW_R08.10/16 80', 'UN', 1, 432, 0, 1.66666667, 720 from orcamentos where numero = 1 and vendedor_id = auth.uid();
select pg_temp.checar(exists (select 1 from orcamento_itens where ordem = 90 and preco_com_ipi = 720), 'banco aceita custo ÷ 0,60 exato (432 → 720)');
delete from orcamento_itens where ordem = 90;
-- Desconto por item: até 5% (preço = ceil(custo × mult × (1 − desconto))).
insert into orcamento_itens (orcamento_id, ordem, origem, descricao, unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, desconto, preco_com_ipi)
select id, 91, 'AVULSO', 'CURVA C22FF.10/16 150', 'UN', 1, 404.3373, 0.0325, 1.5, 0.05, 577 from orcamentos where numero = 1 and vendedor_id = auth.uid();
select pg_temp.checar(exists (select 1 from orcamento_itens where ordem = 91 and preco_com_ipi = 577), 'desconto de 5%: 404,34 × 1,5 × 0,95 → 577');
do $$ begin
  begin
    insert into orcamento_itens (orcamento_id, ordem, origem, descricao, unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, desconto, preco_com_ipi)
    select id, 92, 'AVULSO', 'DESCONTO DEMAIS', 'UN', 1, 100, 0.0325, 1.5, 0.06, 141 from orcamentos where numero = 1 and vendedor_id = auth.uid();
    raise exception 'FALHOU: aceitou desconto de 6%%';
  exception when check_violation then raise notice 'ok - banco recusa desconto acima de 5%%';
  end;
end $$;
delete from orcamento_itens where ordem = 91;
reset role;
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000f1';  -- Marco
select criar_orcamento(null);
select pg_temp.checar((select numero = 2207 from orcamentos where vendedor_id = auth.uid()), 'outro vendedor continua do ponto definido pelo Admin (2.206 → 2.207)');
reset role;

-- Orçamento só do dono: outro vendedor VÊ, mas não altera; Gerente e Admin alteram qualquer um.
insert into auth.users (id, email, raw_user_meta_data) values ('00000000-0000-0000-0000-0000000000f2', 'chefe@teste', '{"nome":"Chefe"}');
update perfis set ativo = true, papel = 'gerente' where email = 'chefe@teste';
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';  -- outro vendedor
select pg_temp.checar((select count(*) = 1 from orcamentos where vendedor_id = '00000000-0000-0000-0000-0000000000f1'), 'vendedor VÊ o orçamento de outro vendedor');
with u as (update orcamentos set obra = 'invasão' where vendedor_id = '00000000-0000-0000-0000-0000000000f1' returning 1)
select pg_temp.checar((select count(*) = 0 from u), 'vendedor NÃO altera o orçamento de outro vendedor');
do $$ begin
  begin
    insert into orcamento_itens (orcamento_id, ordem, origem, descricao, unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi)
    select id, 1, 'AVULSO', 'INTRUSO', 'UN', 1, 100, 0, 1.5, 150 from orcamentos where vendedor_id = '00000000-0000-0000-0000-0000000000f1';
    raise exception 'FALHOU: vendedor pôs item no orçamento de outro';
  exception when insufficient_privilege then raise notice 'ok - vendedor NÃO põe item no orçamento de outro vendedor';
  end;
  begin
    perform nova_versao_orcamento((select id from orcamentos where vendedor_id = '00000000-0000-0000-0000-0000000000f1'));
    raise exception 'FALHOU: vendedor fez nova versão do orçamento de outro';
  exception when insufficient_privilege then raise notice 'ok - vendedor NÃO faz nova versão do orçamento de outro vendedor';
  end;
end $$;
reset role;
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000f2';  -- gerente
with u as (update orcamentos set obra = 'ETA Chefe' where vendedor_id = '00000000-0000-0000-0000-0000000000f1' returning 1)
select pg_temp.checar((select count(*) = 1 from u), 'gerente altera o orçamento de qualquer vendedor');
insert into orcamento_itens (orcamento_id, ordem, origem, descricao, unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi)
select id, 1, 'AVULSO', 'ITEM DO CHEFE', 'UN', 1, 100, 0, 1.5, 150 from orcamentos where vendedor_id = '00000000-0000-0000-0000-0000000000f1';
select pg_temp.checar(exists (select 1 from orcamento_itens where descricao = 'ITEM DO CHEFE'), 'gerente põe item no orçamento de qualquer vendedor');
delete from orcamento_itens where descricao = 'ITEM DO CHEFE';
update orcamentos set obra = null where vendedor_id = '00000000-0000-0000-0000-0000000000f1';
reset role;
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';  -- admin
with u as (update orcamentos set obra = obra where vendedor_id = '00000000-0000-0000-0000-0000000000f1' returning 1)
select pg_temp.checar((select count(*) = 1 from u), 'admin altera o orçamento de qualquer vendedor');
reset role;
update perfis set ativo = false where email = 'chefe@teste';  -- não interfere nos avisos dos testes seguintes

set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
-- Itens: o banco confere a regra do preço.
insert into orcamento_itens (orcamento_id, ordem, origem, marca, codigo_fornecedor, descricao, unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi)
select id, 1, 'TABELA', 'PAM', 'E344605-02', 'TUBO TK10JGSAZ 80 6000', 'M', 12, 294.4277, 0.0325, 1.6, 472
from orcamentos where numero = 1 and vendedor_id = auth.uid();
do $$ begin
  begin
    insert into orcamento_itens (orcamento_id, ordem, origem, descricao, unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi)
    select id, 2, 'AVULSO', 'PREÇO ERRADO', 'UN', 1, 100, 0.0325, 1.6, 150 from orcamentos where numero = 1 and vendedor_id = auth.uid();
    raise exception 'FALHOU: aceitou preço fora da regra';
  exception when check_violation then raise notice 'ok - banco recusa preço fora da regra (custo × multiplicador, para cima)';
  end;
  begin
    insert into orcamento_itens (orcamento_id, ordem, origem, descricao, unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi)
    select id, 2, 'AVULSO', 'FRAÇÃO EM UN', 'UN', 1.5, 100, 0.0325, 1.6, 160 from orcamentos where numero = 1 and vendedor_id = auth.uid();
    raise exception 'FALHOU: UN fracionado';
  exception when check_violation then raise notice 'ok - item em UN não aceita fração';
  end;
end $$;
insert into orcamento_itens (orcamento_id, ordem, origem, descricao, unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi)
select id, 2, 'AVULSO', 'DESCONTO 1,45', 'UN', 3, 100, 0.0325, 1.45, 145 from orcamentos where numero = 1 and vendedor_id = auth.uid();
select pg_temp.checar((select total = 472 * 12 + 145 * 3 and qtd_itens = 2 from orcamentos_resumo where numero = 1 and vendedor_id = auth.uid()),
  'total do orçamento = soma de preço × quantidade');

-- Versões.
select nova_versao_orcamento((select id from orcamentos where numero = 1 and vendedor_id = auth.uid() and atual));
select pg_temp.checar((select count(*) = 2 and count(*) filter (where atual) = 1 and max(versao) = 2 from orcamentos where numero = 1 and vendedor_id = auth.uid()),
  'nova versão: anterior fica no histórico, só uma é a atual');
select pg_temp.checar((select qtd_itens = 2 and total = 472 * 12 + 145 * 3 from orcamentos_resumo where numero = 1 and versao = 2 and vendedor_id = auth.uid()),
  'nova versão copia os itens');
select pg_temp.checar((select bool_and(raiz_id = (select id from orcamentos where numero = 1 and versao = 1 and vendedor_id = auth.uid()))
                       from orcamentos where numero = 1 and vendedor_id = auth.uid()), 'versões ligadas à mesma proposta (raiz)');
update orcamento_itens set quantidade = 99
where orcamento_id = (select id from orcamentos where numero = 1 and versao = 1 and vendedor_id = auth.uid());
select pg_temp.checar((select bool_and(quantidade <> 99) from orcamento_itens
                       where orcamento_id = (select id from orcamentos where numero = 1 and versao = 1 and vendedor_id = auth.uid())),
  'versão antiga não pode ter itens alterados');
do $$ begin
  begin
    perform nova_versao_orcamento((select id from orcamentos where numero = 1 and versao = 1 and vendedor_id = auth.uid()));
    raise exception 'FALHOU: revisou versão antiga';
  exception when invalid_parameter_value then raise notice 'ok - só a versão atual pode ser revisada';
  end;
end $$;
select pg_temp.checar((select count(*) >= 4 from orcamentos), 'vendas vê os orçamentos de todos os vendedores');
reset role;

-- Estoque não vê orçamentos nem cria; não altera clientes.
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000c';
select pg_temp.checar((select count(*) = 0 from orcamentos) and (select count(*) = 0 from orcamento_itens), 'estoque não vê orçamentos');
select pg_temp.checar((select count(*) = 2 from clientes), 'estoque vê clientes (endereço de entrega)');
update clientes set contato = 'hack';
select pg_temp.checar((select bool_and(coalesce(contato, '') <> 'hack') from clientes), 'estoque não altera clientes');
do $$ begin
  begin
    perform criar_orcamento(null);
    raise exception 'FALHOU: estoque criou orçamento';
  exception when insufficient_privilege then raise notice 'ok - estoque não cria orçamento';
  end;
  begin
    perform salvar_meus_dados_proposta('x', 'x', 'x', 'MT_COMPLETO');
    raise exception 'FALHOU: estoque salvou dados de proposta';
  exception when insufficient_privilege then raise notice 'ok - só quem vende tem dados de proposta';
  end;
end $$;
reset role;

-- Dados do vendedor para o PDF (migração 9)
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000f1';  -- Marco vê dados do outro vendedor
select pg_temp.checar((select email = 'vendas3@mtsaneamento.com.br' and modelo = 'MT_COMPLETO'
                       from dados_vendedor_proposta('00000000-0000-0000-0000-00000000000b')), 'vendas vê os dados de proposta de outro vendedor (para o PDF)');
reset role;
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000c';
do $$ begin
  begin
    perform * from dados_vendedor_proposta('00000000-0000-0000-0000-00000000000b');
    raise exception 'FALHOU: estoque leu dados de vendedor';
  exception when insufficient_privilege then raise notice 'ok - estoque não lê dados de proposta de vendedor';
  end;
end $$;
reset role;

-- Migração 10: OBRA, entrega em texto, versão copia, apagar.
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
update orcamentos set obra = 'ETA Petrópolis' where numero = 2 and vendedor_id = auth.uid();
insert into orcamento_itens (orcamento_id, ordem, origem, descricao, unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, desconto, preco_com_ipi, entrega, material)
select id, 1, 'AVULSO', 'CURVA C45FF.10 600', 'UN', 2, 100, 0, 1.6, 0.03, 156, 'IMEDIATO', 'FF' from orcamentos where numero = 2 and vendedor_id = auth.uid();
select nova_versao_orcamento((select id from orcamentos where numero = 2 and vendedor_id = auth.uid() and atual));
select pg_temp.checar((select o.obra = 'ETA Petrópolis' and i.entrega = 'IMEDIATO' and i.material = 'FF'
                       from orcamentos o join orcamento_itens i on i.orcamento_id = o.id where o.numero = 2 and o.versao = 2 and o.vendedor_id = auth.uid()),
  'nova versão copia OBRA, entrega "IMEDIATO" e material');
select pg_temp.checar((select i.desconto = 0.03 and i.preco_com_ipi = 156
                       from orcamentos o join orcamento_itens i on i.orcamento_id = o.id where o.numero = 2 and o.versao = 2 and o.vendedor_id = auth.uid()),
  'nova versão copia o desconto do item (3%: 100 × 1,6 × 0,97 → 156)');
select pg_temp.checar((select apagar_orcamento((select id from orcamentos where numero = 2 and versao = 2 and vendedor_id = auth.uid()))) = 2,
  'apagar orçamento apaga todas as versões');
select pg_temp.checar((select count(*) = 0 from orcamentos where numero = 2 and vendedor_id = auth.uid()) and
                      (select count(*) = 0 from orcamento_itens where descricao = 'CURVA C45FF.10 600'), 'versões e itens apagados');
select aprovar_orcamento((select id from orcamentos where numero = 1 and vendedor_id = auth.uid() and atual));
do $$ begin
  begin
    perform apagar_orcamento((select id from orcamentos where numero = 1 and vendedor_id = auth.uid() and atual));
    raise exception 'FALHOU: apagou aprovado';
  exception when invalid_parameter_value then raise notice 'ok - orçamento aprovado não pode ser apagado';
  end;
  begin
    perform apagar_orcamento((select id from orcamentos where vendedor_id = '00000000-0000-0000-0000-0000000000f1' limit 1));
    raise exception 'FALHOU: apagou de outro vendedor';
  exception when insufficient_privilege then raise notice 'ok - vendedor não apaga orçamento de outro vendedor';
  end;
end $$;
reset role;
select pg_temp.checar((select count(*) = 2 from auditoria where tabela = 'orcamentos' and acao = 'DELETE'), 'auditoria guarda as 2 versões apagadas');
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';  -- admin apaga de qualquer vendedor
select pg_temp.checar((select apagar_orcamento((select id from orcamentos where vendedor_id = '00000000-0000-0000-0000-0000000000f1' limit 1))) = 1,
  'admin apaga orçamento de qualquer vendedor');
reset role;

reset role;
select pg_temp.checar((select (valor #>> '{}')::numeric = 1.4 from configuracoes where chave = 'multiplicador_fabricado'), 'tubo fabricado usa × 1,4 (configuração)');
