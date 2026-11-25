-- "Voltar ao valor de começo" do Editar total (Victor, 25/11/2026): guarda o multiplicador que o item tinha antes do
-- primeiro "Editar total". Voltar = restaura e limpa. Mudar o multiplicador do item à mão (ou "para todos") limpa,
-- porque a escolha nova passa a ser a de começo.
alter table public.orcamento_itens add column multiplicador_antes_ajuste numeric(12, 8)
  check (multiplicador_antes_ajuste is null or multiplicador_antes_ajuste > 0);
