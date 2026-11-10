# Fase 3 (parte 2) — Orçamentos e PDF (10/11/2026)

## Como usar
1. **Orçamentos → Novo.** Busque o cliente (nome, CNPJ ou cidade), cadastre um cliente novo, ou comece sem cliente.
2. **Adicione itens.** Busque nas tabelas vigentes (PAM na modalidade do orçamento, CIF ou FOB, e Angolini) ou no estoque. Também dá para lançar um **item avulso** (descrição, custo com IPI e IPI).
3. **Ajuste cada item** tocando nele: quantidade, **multiplicador** (desconto), água/esgoto, prazo de entrega e descrição.
4. **Preencha cliente, entrega e condições.** O que faltava no cadastro do cliente é completado automaticamente.
5. **Ver PDF** ou **Enviar (WhatsApp)**. No celular, abre o menu de compartilhar já com o PDF anexado. No computador, baixa o PDF e abre o WhatsApp do cliente.
6. **Acompanhe a situação:** Rascunho → Enviado → Aprovado/Perdido. **Nova versão** guarda a anterior no histórico.

## Regras garantidas
- **Preço com IPI = ARRED.PARA.CIMA(custo com IPI × multiplicador)**, em reais inteiros.
  - O **banco recusa** qualquer preço fora dessa regra.
  - O custo vem sempre do banco (tabela vigente ou estoque), nunca do navegador.
- **Angolini:** custo **com IPI** da tabela, com o preço de **água ou esgoto** conforme a aplicação do item.
- **Sem IPI = preço ÷ (1 + IPI); IPI = diferença.** Quando o IPI é 0%, aparece "-".
- **Numeração por vendedor:** começa em 1, ou continua do número que o Admin define em **Usuários**. Duas pessoas criando ao mesmo tempo não geram número repetido.
- **Nome do registro:** `CLIENTE - DD.MM.AA`. **Arquivo:** `PROPOSTA - RAZÃO SOCIAL - NÚMERO - DD.MM.AAAA.pdf`.
- **Versões:** a anterior fica só para consulta (os itens não mudam). No PDF, o número sai como `2.206-R1`, `2.206-R2`…
- **Tubo DN100 K7 → K9:** se o item escolhido for TK7 DN100, o sistema troca pelo TK9 equivalente e avisa.
- **Quem pode:**
  - Vendas, Gerente e Admin criam e editam; qualquer pessoa de Vendas aprova.
  - Leitura só consulta.
  - Estoque, Logística e Financeiro não veem orçamentos.

## Modelos do PDF (cada vendedor escolhe em Mais → Meus dados da proposta)
- **MT completo:** reproduz o PDF da Brasil Infra, com as **medidas tiradas do original** (A4 paisagem, colunas, margens e rodapé com as 5 observações).
  - Teste automático: os 26 itens dão exatamente R$ 61.040,00, e cada coluna (sem IPI, IPI, com IPI, total) bate.
- **MT simples:** reproduz a aba PROPOSTA da planilha do Marco. Falta um **PDF real do Marco** para acertar os detalhes.

## Dados carregados
- **284 clientes** da planilha comercial (229 com CNPJ/CPF válido). Relatório em `dados/saida/relatorio-clientes.md` (não versionado).
- **Angolini:** setembro/2026 (1.094 itens, vigente, água e esgoto) e 28/05/2026 (histórico).
