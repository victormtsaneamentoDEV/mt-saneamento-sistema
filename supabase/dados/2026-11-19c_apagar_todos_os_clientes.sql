-- JÁ APLICADO em 19/11/2026 (285 clientes apagados). Não rodar de novo.
-- Victor: "apague todos os clientes do sistema" → confirmou "apagar de vez". O único orçamento ligado a um cliente fica
-- só com o nome/CNPJ escritos nele (cliente_id = null). Nenhum pedido estava ligado. Volta só pelo backup diário.
-- A tabela clientes tem a trava trg_clientes_sem_delete (o sistema só esconde cliente); desligada SÓ nesta transação
-- (session_replication_role = replica), com a confirmação dupla do Victor ("apagar de vez").
begin;
set local session_replication_role = replica;
update public.orcamentos set cliente_id = null where cliente_id is not null;
update public.pedidos set cliente_id = null where cliente_id is not null;
delete from public.clientes;
select (select count(*) from public.clientes) clientes_restantes,
       (select count(*) from public.orcamentos where cliente_id is not null) orcamentos_ligados;
commit;
