-- JÁ APLICADO em 30/11/2026 (Victor: "os itens que têm o mínimo 5 para repor, coloque como 20").
-- Testado antes em transação com rollback: 719 produtos (550 ativos) mudaram de 5 para 20; nenhum ficou com 5;
-- "abaixo do mínimo" (status REPOR, fora de revisão) passou de 135 para 258. Anéis (100), tubos PB (30) e 0 não mudam.
update produtos set estoque_minimo = 20 where estoque_minimo = 5;
