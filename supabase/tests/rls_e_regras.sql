-- Testes do banco: permissões por papel (RLS), razão imutável, saldo por marca e status.
-- Rodar com: supabase/tests/rodar.sh   (aplica stub + migrações num banco limpo e roda este arquivo)
\set ON_ERROR_STOP 1
\set QUIET 1

create or replace function pg_temp.checar(ok boolean, msg text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'FALHOU: %', msg; end if;
  raise notice 'ok - %', msg;
end $$;

-- Usuários de teste (um por papel) ------------------------------------------------
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'admin@teste',   '{"nome":"Admin","celular":"65999990000"}'),
  ('00000000-0000-0000-0000-00000000000b', 'vendas@teste',  '{"nome":"Vendedor"}'),
  ('00000000-0000-0000-0000-00000000000c', 'estoque@teste', '{"nome":"Estoquista"}'),
  ('00000000-0000-0000-0000-00000000000d', 'logist@teste',  '{"nome":"Logística"}'),
  ('00000000-0000-0000-0000-00000000000e', 'novo@teste',    '{"nome":"Recém cadastrado"}');

select pg_temp.checar((select count(*) = 5 and bool_and(not ativo) from perfis), 'cadastro cria perfil INATIVO automaticamente');
select pg_temp.checar((select celular from perfis where email = 'admin@teste') = '65999990000', 'celular do cadastro vai para o perfil');

update perfis set ativo = true, papel = 'admin'     where email = 'admin@teste';
update perfis set ativo = true, papel = 'vendas'    where email = 'vendas@teste';
update perfis set ativo = true, papel = 'estoque'   where email = 'estoque@teste';
update perfis set ativo = true, papel = 'logistica' where email = 'logist@teste';

-- Dados base (como superusuário, igual à importação) --------------------------------
insert into categorias (nome) values ('JDTA');
insert into produtos (codigo, categoria_id, descricao, unidade, estoque_minimo)
values ('JDTA-0001', 1, 'JDTA DN 50', 'UN', 5), ('JDTA-0002', 1, 'JDTA DN 80', 'UN', 5);
insert into custos (produto_id, custo_com_ipi, fonte)
select id, 406.13, 'teste' from produtos where codigo = 'JDTA-0001';
insert into movimentos (produto_id, marca_id, tipo, quantidade, origem_id)
select p.id, m.id, 'INICIAL', 40, 'T:1' from produtos p, marcas m where p.codigo = 'JDTA-0001' and m.nome = 'SEM MARCA';
insert into movimentos (produto_id, marca_id, tipo, quantidade, origem_id)
select p.id, m.id, 'ENTRADA', 10, 'T:2' from produtos p, marcas m where p.codigo = 'JDTA-0001' and m.nome = 'PAM';
insert into movimentos (produto_id, marca_id, tipo, quantidade, origem_id)
select p.id, m.id, 'SAIDA', 12, 'T:3' from produtos p, marcas m where p.codigo = 'JDTA-0001' and m.nome = 'PAM';

-- Saldo e status ----------------------------------------------------------------------
select pg_temp.checar((select saldo = 38 from estoque_produtos where codigo = 'JDTA-0001'), 'saldo total = inicial + entradas - saídas (40 + 10 - 12 = 38)');
select pg_temp.checar((select (por_marca ->> 'PAM')::numeric = -2 and (por_marca ->> 'SEM MARCA')::numeric = 40
                       from estoque_produtos where codigo = 'JDTA-0001'), 'saldo por marca (PAM -2, SEM MARCA 40)');
select pg_temp.checar((select tem_marca_negativa from estoque_produtos where codigo = 'JDTA-0001'), 'marca negativa é sinalizada (não é silenciosa)');
select pg_temp.checar((select status = 'ZERADO' from estoque_produtos where codigo = 'JDTA-0002'), 'sem movimento = ZERADO');
select pg_temp.checar((select valor_total = 15432.94 from estoque_valorizado where codigo = 'JDTA-0001'), 'valor total = saldo × custo com IPI (38 × 406,13)');

-- Razão imutável ------------------------------------------------------------------------
do $$ begin
  begin
    update movimentos set quantidade = 1 where origem_id = 'T:1';
    raise exception 'FALHOU: alterou movimento';
  exception when check_violation then raise notice 'ok - movimento não pode ser alterado';
  end;
  begin
    delete from movimentos where origem_id = 'T:1';
    raise exception 'FALHOU: apagou movimento';
  exception when check_violation then raise notice 'ok - movimento não pode ser apagado';
  end;
  begin
    delete from produtos where codigo = 'JDTA-0002';
    raise exception 'FALHOU: apagou produto';
  exception when check_violation then raise notice 'ok - produto não pode ser apagado (só exclusão lógica)';
  end;
  begin
    insert into movimentos (produto_id, marca_id, tipo, quantidade)
    select id, 1, 'AJUSTE_SAIDA', 1 from produtos where codigo = 'JDTA-0001';
    raise exception 'FALHOU: ajuste sem motivo';
  exception when check_violation then raise notice 'ok - ajuste exige motivo';
  end;
  begin
    insert into movimentos (produto_id, marca_id, tipo, quantidade)
    select id, 1, 'ENTRADA', 0 from produtos where codigo = 'JDTA-0001';
    raise exception 'FALHOU: quantidade zero';
  exception when check_violation then raise notice 'ok - quantidade precisa ser > 0';
  end;
end $$;

select pg_temp.checar((select count(*) >= 3 from auditoria where tabela = 'movimentos'), 'auditoria registra lançamentos');

-- RLS por papel -----------------------------------------------------------------------
-- Estoquista: vê saldo, NÃO vê custo, lança movimento, não mexe no catálogo.
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000c';
select pg_temp.checar((select count(*) = 2 from estoque_produtos), 'estoque: vê o estoque');
select pg_temp.checar((select count(*) = 0 from custos), 'estoque: NÃO vê custos');
select pg_temp.checar((select valor_unitario is null from estoque_valorizado where codigo = 'JDTA-0001'), 'estoque: valor unitário aparece vazio');
insert into movimentos (produto_id, marca_id, tipo, quantidade, motivo)
select id, 1, 'ENTRADA', 3, 'teste estoquista' from produtos where codigo = 'JDTA-0002';
select pg_temp.checar((select usuario_id = '00000000-0000-0000-0000-00000000000c' from movimentos where motivo = 'teste estoquista'),
  'estoque: lançamento grava o autor automaticamente');
update produtos set descricao = 'hack' where codigo = 'JDTA-0002';
select pg_temp.checar((select descricao <> 'hack' from produtos where codigo = 'JDTA-0002'), 'estoque: não altera o catálogo');
do $$ begin
  begin
    insert into movimentos (produto_id, marca_id, tipo, quantidade, usuario_id)
    select id, 1, 'ENTRADA', 1, '00000000-0000-0000-0000-00000000000a' from produtos where codigo = 'JDTA-0002';
    raise exception 'FALHOU: lançou em nome de outro';
  exception when insufficient_privilege then raise notice 'ok - estoque: não lança em nome de outra pessoa';
  end;
end $$;
reset role;

-- Vendedor: vê custo, altera catálogo, NÃO lança estoque.
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select pg_temp.checar((select count(*) = 1 from custos), 'vendas: vê custos');
update produtos set obs_revisao = 'revisado por vendas' where codigo = 'JDTA-0002';
select pg_temp.checar((select obs_revisao = 'revisado por vendas' from produtos where codigo = 'JDTA-0002'), 'vendas: altera o catálogo');
do $$ begin
  begin
    insert into movimentos (produto_id, marca_id, tipo, quantidade)
    select id, 1, 'ENTRADA', 1 from produtos where codigo = 'JDTA-0002';
    raise exception 'FALHOU: vendas lançou estoque';
  exception when insufficient_privilege then raise notice 'ok - vendas: não lança estoque direto';
  end;
end $$;
select pg_temp.checar((select count(*) = 1 from perfis), 'vendas: só vê o próprio perfil');
select pg_temp.checar((select count(*) = 0 from auditoria), 'vendas: não lê a auditoria');
reset role;

-- Logística: não vê custo.
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000d';
select pg_temp.checar((select count(*) = 0 from custos), 'logística: NÃO vê custos');
reset role;

-- Cadastro ainda não liberado: não vê nada.
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000e';
select pg_temp.checar((select count(*) = 0 from produtos), 'usuário não liberado: não vê produtos');
select pg_temp.checar((select count(*) = 0 from movimentos), 'usuário não liberado: não vê movimentos');
reset role;

-- Visitante (anon) sem acesso.
set role anon;
do $$ begin
  begin
    perform 1 from produtos;
    raise exception 'FALHOU: anon leu produtos';
  exception when insufficient_privilege then raise notice 'ok - visitante sem login: sem acesso';
  end;
end $$;
reset role;

-- Admin: vê todos os perfis e a auditoria, libera usuários.
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
select pg_temp.checar((select count(*) = 5 from perfis), 'admin: vê todos os perfis');
update perfis set ativo = true, papel = 'financeiro' where email = 'novo@teste';
select pg_temp.checar((select ativo and papel = 'financeiro' from perfis where email = 'novo@teste'), 'admin: libera cadastro e define papel');
select pg_temp.checar((select count(*) > 0 from auditoria where tabela = 'perfis' and usuario_id = '00000000-0000-0000-0000-00000000000a'),
  'auditoria guarda quem alterou');
reset role;

-- Vendedor não pode se promover.
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
update perfis set papel = 'admin' where email = 'vendas@teste';
reset role;
select pg_temp.checar((select papel = 'vendas' from perfis where email = 'vendas@teste'), 'vendas: não consegue virar admin');


-- Consultas das telas (migração 3) -------------------------------------------------------
insert into produtos (codigo, categoria_id, descricao, unidade, em_revisao, obs_revisao) values ('VAL-1', 1, 'VÁLVULA GAVETA DN 100', 'UN', true, 'conferir DN');
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select pg_temp.checar((select count(*) = 1 from buscar_estoque('valvula')), 'busca ignora acento ("valvula" acha "VÁLVULA")');
select pg_temp.checar((select count(*) = 1 from buscar_estoque('gaveta 100')), 'busca com várias palavras');
select pg_temp.checar((select count(*) = 0 from buscar_estoque('gaveta 150')), 'busca exige todas as palavras');
select pg_temp.checar((select count(*) = 3 from buscar_estoque('jdta')), 'busca pela categoria');
select pg_temp.checar((select count(*) = 1 from buscar_estoque(null, 'NEGATIVO')), 'filtro NEGATIVO inclui marca negativa');
select pg_temp.checar((select count(*) = 1 from buscar_estoque(null, 'REVISAO')), 'filtro REVISAO');
select pg_temp.checar((select count(*) = 2 from buscar_estoque(null, 'SEM_VALOR')), 'filtro SEM_VALOR (vendas vê custo)');
select pg_temp.checar((select (r ->> 'valor')::numeric = 15432.94 and (r ->> 've_custo')::boolean from resumo_estoque() r), 'resumo: vendas vê o valor');
select pg_temp.checar((select count(*) = 3 from historico_produto((select id from produtos where codigo = 'JDTA-0001'))), 'histórico do produto');
reset role;
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000c';
select pg_temp.checar((select r -> 'valor' = 'null'::jsonb and not (r ->> 've_custo')::boolean from resumo_estoque() r), 'resumo: estoque NÃO vê valor (nulo, não zero)');
select pg_temp.checar((select bool_and(valor_total is null) from buscar_estoque()), 'estoque: valor total vem nulo na busca');
select pg_temp.checar((select autor = 'Estoquista' from historico_produto((select id from produtos where codigo = 'JDTA-0002')) limit 1),
  'histórico mostra o nome de quem lançou');
reset role;
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000e';
update perfis set ativo = false where email = 'novo@teste';
reset role;
update perfis set ativo = false where email = 'novo@teste';
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000e';
do $$ begin
  begin
    perform * from historico_produto((select id from produtos limit 1));
    raise exception 'FALHOU: inativo leu histórico';
  exception when insufficient_privilege then raise notice 'ok - usuário inativo não lê histórico';
  end;
end $$;
reset role;

\echo 'TODOS OS TESTES DO BANCO PASSARAM'
