-- Fase 4: pedidos (vendedores conduzem; estoque reservado ao aprovar e baixado ao enviar).
\set ON_ERROR_STOP 1
\set QUIET 1
create or replace function pg_temp.checar(ok boolean, msg text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'FALHOU: %', msg; end if;
  raise notice 'ok - %', msg;
end $$;
create or replace function pg_temp.disp(cod text, marca text) returns numeric language sql as $$
  select coalesce((select d.disponivel from disponibilidade d join produtos p on p.id = d.produto_id where p.codigo = $1 and d.marca = $2), 0)
$$;
create or replace function pg_temp.saldo(cod text, marca text) returns numeric language sql as $$
  select coalesce((select s.saldo from saldos_marca s join produtos p on p.id = s.produto_id join marcas m on m.id = s.marca_id
                   where p.codigo = $1 and m.nome = $2), 0)
$$;

-- Estado vindo dos testes anteriores: JDTA-0001 = SEM MARCA 30, PAM 5.
select pg_temp.checar(pg_temp.saldo('JDTA-0001', 'SEM MARCA') = 30 and pg_temp.saldo('JDTA-0001', 'PAM') = 5, 'estado inicial do estoque para os pedidos');
update perfis set ativo = true where email = 'novo@teste';  -- financeiro ativo para receber o aviso de "Confirmado"

set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';  -- vendas
select criar_orcamento(null);
insert into orcamento_itens (orcamento_id, ordem, origem, produto_id, descricao, unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi)
select o.id, 1, 'ESTOQUE', p.id, 'JDTA DN 50', 'UN', 3, 406.13, 0.0325, 1.6, 650
from orcamentos o, produtos p where o.vendedor_id = auth.uid() and o.numero = (select max(numero) from orcamentos where vendedor_id = auth.uid()) and p.codigo = 'JDTA-0001';
insert into orcamento_itens (orcamento_id, ordem, origem, descricao, unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi)
select o.id, 2, 'AVULSO', 'VÁLVULA ESPECIAL', 'UN', 2, 100, 0.0325, 1.6, 160
from orcamentos o where o.vendedor_id = auth.uid() and o.numero = (select max(numero) from orcamentos where vendedor_id = auth.uid());
create temp table t_orc as select max(id) id from orcamentos where vendedor_id = auth.uid();

do $$ begin
  begin
    update orcamentos set status = 'APROVADO' where id = (select id from t_orc);
    raise exception 'FALHOU: aprovou sem pedido';
  exception when check_violation then raise notice 'ok - não dá para marcar APROVADO sem criar o pedido';
  end;
end $$;
reset role;

-- Estoque não aprova.
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000c';
do $$ begin
  begin
    perform aprovar_orcamento((select id from t_orc));
    raise exception 'FALHOU: estoque aprovou';
  exception when insufficient_privilege then raise notice 'ok - estoque (Leandro) não conduz pedidos';
  end;
end $$;
reset role;

set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
create temp table t_ped as select aprovar_orcamento((select id from t_orc)) id;
select pg_temp.checar((select etapa = 'VENDIDO' and total = 650 * 3 + 160 * 2 from pedidos where id = (select id from t_ped)), 'aprovar cria o pedido (VENDIDO) com o total');
select pg_temp.checar((select status = 'APROVADO' from orcamentos where id = (select id from t_orc)), 'orçamento fica APROVADO');
select pg_temp.checar((select aprovar_orcamento((select id from t_orc))) = (select id from t_ped), 'aprovar de novo não cria outro pedido');
select pg_temp.checar((select string_agg(situacao::text, ',' order by ordem) = 'ESTOQUE,PENDENTE' from pedido_itens where pedido_id = (select id from t_ped)),
  'item do estoque já sai reservado; avulso fica pendente');
select pg_temp.checar(pg_temp.disp('JDTA-0001', 'SEM MARCA') = 27 and pg_temp.saldo('JDTA-0001', 'SEM MARCA') = 30,
  'reserva tira do disponível (30 → 27), não do saldo');
reset role;
select pg_temp.checar((select array_agg(u.email::text order by u.email) = '{admin@teste,estoque@teste}' from notificacoes n join auth.users u on u.id = n.usuario_id
                        where n.pedido_id = (select id from t_ped)),
  'pedido novo avisa Admin e Estoque (tem reserva); não avisa quem aprovou nem os outros vendedores');
select pg_temp.checar((select bool_and(texto like 'Novo pedido nº %Itens reservados no estoque.') from notificacoes where pedido_id = (select id from t_ped)), 'aviso do pedido novo diz que há reserva');

set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
do $$ begin
  begin
    perform mudar_etapa_pedido((select id from t_ped), 'CONFERENCIA');
    perform mudar_etapa_pedido((select id from t_ped), 'CONFIRMADO');
    raise exception 'FALHOU: confirmou com item pendente';
  exception when check_violation then raise notice 'ok - não confirma com item pendente';
  end;
end $$;
select definir_item_pedido((select id from pedido_itens where pedido_id = (select id from t_ped) and ordem = 2), 'ENCOMENDAR');
select pg_temp.checar((select etapa = 'CONFERENCIA' from pedidos where id = (select id from t_ped)), 'definir item leva o pedido para CONFERÊNCIA');
-- Trocar a marca do item 1 para PAM (5 disponíveis).
select pg_temp.checar((select definir_item_pedido((select id from pedido_itens where pedido_id = (select id from t_ped) and ordem = 1), 'ESTOQUE', null,
                                                 (select id from marcas where nome = 'PAM'))) = 3, 'trocar a marca da reserva (agora PAM)');
select pg_temp.checar(pg_temp.disp('JDTA-0001', 'SEM MARCA') = 30 and pg_temp.disp('JDTA-0001', 'PAM') = 2, 'reserva antiga liberada, nova na PAM');
do $$ begin
  begin
    perform definir_item_pedido((select id from pedido_itens where pedido_id = (select id from t_ped) and ordem = 1), 'ESTOQUE', null,
                                (select id from marcas where nome = 'INAPI'));
    raise exception 'FALHOU: reservou sem saldo';
  exception when check_violation then raise notice 'ok - não reserva sem saldo disponível na marca';
  end;
end $$;
select pg_temp.checar(pg_temp.disp('JDTA-0001', 'PAM') = 2, 'tentativa sem saldo não mexe na reserva existente');
do $$ begin
  begin
    perform mudar_etapa_pedido((select id from t_ped), 'PAGO');
    raise exception 'FALHOU: pulou etapa';
  exception when invalid_parameter_value then raise notice 'ok - avança uma etapa de cada vez';
  end;
end $$;
select mudar_etapa_pedido((select id from t_ped), 'CONFIRMADO', 'conferido');
do $$ begin
  begin
    perform mudar_etapa_pedido((select id from t_ped), 'PAGO');
    raise exception 'FALHOU: pago sem entrada';
  exception when check_violation then raise notice 'ok - PAGO exige entrada (ou à vista) recebida';
  end;
end $$;
insert into pedido_pagamentos (pedido_id, tipo, valor, vencimento, recebido_em) values ((select id from t_ped), 'ENTRADA', 500, current_date, current_date);
insert into pedido_pagamentos (pedido_id, tipo, numero, valor, vencimento) values ((select id from t_ped), 'PARCELA', 1, 735, current_date + 30), ((select id from t_ped), 'PARCELA', 2, 735, current_date + 60);
select mudar_etapa_pedido((select id from t_ped), 'PAGO');
reset role;

set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000c';  -- estoque
select pg_temp.checar((select count(*) = 1 from pedidos where id = (select id from t_ped)), 'estoque vê os pedidos (o que está reservado/saindo)');
select pg_temp.checar((select count(*) = 0 from pedido_pagamentos), 'estoque não vê pagamentos');
insert into pedido_eventos (pedido_id, tipo, texto) values ((select id from t_ped), 'COMENTARIO', 'Separado no galpão 2');
select pg_temp.checar(true, 'estoque pode comentar no pedido');
do $$ begin
  begin
    perform mudar_etapa_pedido((select id from t_ped), 'ENVIADO');
    raise exception 'FALHOU: estoque mudou etapa';
  exception when insufficient_privilege then raise notice 'ok - estoque não muda etapa';
  end;
end $$;
reset role;

set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select mudar_etapa_pedido((select id from t_ped), 'ENVIADO', null, 'NF 5501', 'Transportadora X', 'BR123');
select pg_temp.checar(pg_temp.saldo('JDTA-0001', 'PAM') = 2 and pg_temp.disp('JDTA-0001', 'PAM') = 2, 'ENVIADO dá baixa no estoque (PAM 5 → 2) e a reserva some');
select pg_temp.checar((select bool_and(status = 'BAIXADA' and movimento_id is not null) from reservas r join pedido_itens i on i.id = r.pedido_item_id
                       where i.pedido_id = (select id from t_ped) and r.status <> 'CANCELADA'), 'reserva marcada como baixada, ligada ao movimento');
select pg_temp.checar((select motivo like 'Pedido nº %' and documento = 'NF 5501' and usuario_id = '00000000-0000-0000-0000-00000000000b'
                       from movimentos where motivo like 'Pedido nº%' order by criado_em desc limit 1), 'saída com motivo "Pedido nº", NF e quem enviou');
select pg_temp.checar((select codigo_rastreio = 'BR123' and nota_fiscal = 'NF 5501' from pedidos where id = (select id from t_ped)), 'NF e rastreio gravados');
do $$ begin
  begin
    perform mudar_etapa_pedido((select id from t_ped), 'PAGO');
    raise exception 'FALHOU: voltou depois de enviado';
  exception when invalid_parameter_value then raise notice 'ok - pedido enviado não volta de etapa';
  end;
  begin
    perform mudar_etapa_pedido((select id from t_ped), 'CANCELADO');
    raise exception 'FALHOU: cancelou enviado';
  exception when invalid_parameter_value then raise notice 'ok - pedido enviado não pode ser cancelado';
  end;
end $$;
select mudar_etapa_pedido((select id from t_ped), 'ENTREGUE');
do $$ begin
  begin
    perform mudar_etapa_pedido((select id from t_ped), 'ENVIADO');
    raise exception 'FALHOU: mexeu em entregue';
  exception when invalid_parameter_value then raise notice 'ok - pedido entregue fica fechado';
  end;
end $$;
select pg_temp.checar((select array_agg(para::text order by id) = '{VENDIDO,CONFERENCIA,CONFIRMADO,PAGO,ENVIADO,ENTREGUE}' from pedido_eventos where pedido_id = (select id from t_ped) and tipo = 'ETAPA'), 'linha do tempo registra cada etapa');
reset role;
select pg_temp.checar((select count(*) >= 1 from notificacoes where usuario_id = '00000000-0000-0000-0000-00000000000c' and texto like '%Pago → Enviado. Estoque baixado.'),
  'estoque (Leandro) é avisado quando sai mercadoria');

select pg_temp.checar((select count(*) = 1 from notificacoes where usuario_id = '00000000-0000-0000-0000-00000000000e' and texto like '%→ Confirmado.'),
  'financeiro é avisado só quando o pedido é confirmado');
select pg_temp.checar((select count(*) = 0 from notificacoes where usuario_id = '00000000-0000-0000-0000-0000000000f1'), 'outro vendedor (Marco) não recebe avisos do pedido alheio');

-- Cancelar libera a reserva.
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select criar_orcamento(null);
insert into orcamento_itens (orcamento_id, ordem, origem, produto_id, descricao, unidade, quantidade, custo_com_ipi, aliquota_ipi, multiplicador, preco_com_ipi)
select o.id, 1, 'ESTOQUE', p.id, 'JDTA DN 50', 'UN', 4, 406.13, 0.0325, 1.6, 650
from orcamentos o, produtos p where o.vendedor_id = auth.uid() and o.numero = (select max(numero) from orcamentos where vendedor_id = auth.uid()) and p.codigo = 'JDTA-0001';
create temp table t_ped2 as select aprovar_orcamento((select max(id) from orcamentos where vendedor_id = auth.uid())) id;
select pg_temp.checar(pg_temp.disp('JDTA-0001', 'SEM MARCA') = 26, 'segundo pedido reserva 4');
select mudar_etapa_pedido((select id from t_ped2), 'CANCELADO', 'cliente desistiu');
select pg_temp.checar(pg_temp.disp('JDTA-0001', 'SEM MARCA') = 30, 'cancelar libera a reserva');
do $$ begin
  begin
    update orcamentos set status = 'RASCUNHO' where id = (select orcamento_id from pedidos where id = (select id from t_ped2));
    raise exception 'FALHOU: desaprovou com pedido';
  exception when check_violation then raise notice 'ok - orçamento aprovado com pedido não volta para rascunho';
  end;
end $$;
reset role;
