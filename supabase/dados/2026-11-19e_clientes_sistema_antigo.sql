-- JÁ APLICADO em 19/11/2026 (1.329 clientes). Não rodar de novo. Os dados NÃO ficam no repositório (dados pessoais).
-- Victor mandou "clientes.rar" (exportação CFO do sistema antigo, largura fixa, latin1). Importados só os clientes
-- (código C…, 1.329, todos com CNPJ/CPF válido e sem repetição): razão social (56-126), fantasia (21-56, se diferente),
-- CNPJ/CPF (126-146), IE (146-166; produtor rural 1580-1590), endereço/número/complemento (167-227), bairro, cidade, UF,
-- CEP (227-290), telefone (557-572), e-mail (572-732) e as linhas "S" (telefone ou e-mails extras; e-mails da MT ignorados).
-- Fora: o "CONSUMIDOR" genérico (C00001) e os 681 fornecedores (código F…). Contribuinte de ICMS: não informado.
-- O script com os dados foi gerado e aplicado fora do repositório.
select 1;
