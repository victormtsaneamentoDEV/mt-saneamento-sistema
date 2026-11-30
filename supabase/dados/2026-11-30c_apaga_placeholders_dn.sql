-- JÁ APLICADO em 30/11/2026. Não rodar de novo.
-- Victor: apagar os 148 itens inativos com descrição terminando em "DN" sem número (placeholders sem saldo, sem
-- movimento e sem orçamento). Exclusão lógica (excluido_em); dá para recuperar se precisar.
update public.produtos p set excluido_em = now() where p.excluido_em is null and not p.ativo and p.descricao ~ 'DN\s*$'
   and not exists (select 1 from public.saldos_marca s where s.produto_id = p.id and s.saldo <> 0);
