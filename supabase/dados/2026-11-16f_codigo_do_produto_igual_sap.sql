-- JÁ APLICADO em 16/11/2026 (379 produtos).
-- Código do produto = código SAP da PAM (Victor, 16/11/2026: "pode trocar sim" — colocar o id dos itens pelo código SAP).
-- 379 produtos com codigo_sap (sem repetição e sem colidir com outro código). O código antigo vai para
-- codigo_original quando este está vazio (e fica no histórico/auditoria em todos os casos).
-- Orçamentos em rascunho: itens do estoque passam a mostrar o código novo. Orçamentos enviados/aprovados não mudam.
begin;
create temp table troca on commit drop as
  select id, codigo antigo, codigo_sap novo from public.produtos
   where codigo_sap is not null and excluido_em is null and codigo <> codigo_sap;
update public.produtos p
   set codigo = t.novo, codigo_original = coalesce(p.codigo_original, t.antigo)
  from troca t where t.id = p.id;
update public.orcamento_itens i
   set codigo_fornecedor = t.novo
  from troca t, public.orcamentos o
 where i.produto_id = t.id and i.origem = 'ESTOQUE' and o.id = i.orcamento_id and o.status = 'RASCUNHO' and o.atual;
select (select count(*) from troca) trocados;
commit;
