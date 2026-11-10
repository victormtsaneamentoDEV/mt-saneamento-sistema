# Fase 3 (parte 2) — Orçamentos e PDF (10/11/2026)

## Como usar
1. **Orçamentos → Novo.** Busque o cliente (nome, CNPJ ou cidade), cadastre um cliente novo, ou comece sem cliente.
2. **Adicione itens.** Busque nas tabelas vigentes (PAM na modalidade do orçamento, CIF ou FOB, e Angolini) ou no estoque. Também dá para lançar um **item avulso** (descrição, custo com IPI e IPI).
3. **Ajuste cada item** tocando nele: quantidade, **multiplicador** (desconto), água/esgoto, prazo de entrega e descrição.
4. **Preencha cliente, entrega e condições.** O que faltava no cadastro do cliente é completado automaticamente.
5. **Ver PDF** ou **Enviar (WhatsApp)**. No celular, abre o menu de compartilhar já com o PDF anexado. No computador, baixa o PDF e abre o WhatsApp do cliente.
6. **Acompanhe a situação:** Rascunho → Enviado → Aprovado/Perdido. **Nova versão** guarda a anterior no histórico. **Apagar** remove um orçamento feito errado.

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

## Modelo do PDF (único para todos)
Segue a planilha Google **"Modelo Proposta MT Saneamento" → aba "Modelo de Proposta"**, que tem a mesma base do PDF da Brasil Infra:
- cabeçalho da tabela em **#3b3737**;
- dados da empresa em negrito;
- cliente com os campos **CLIENTE / CNPJ / IE · ENTREGA / ENDEREÇO / CIDADE · OBRA / TEL-CEL / ESTADO · CONTATO / E-MAIL**;
- coluna de entrega em **dias ou "IMEDIATO"**.

O que muda de um vendedor para outro é só **VENDEDOR / CELULAR / E-MAIL**, que vêm do login (Mais → Meus dados da proposta).

## Tubo fabricado (aba "Tubo fabricado" no orçamento)
Mesma regra da aba **Consulta** da planilha da MT:
- **custo** = (tubo base R$/m × L + (flange avulso + solda) × nº de flanges + adicional) × 1,05;
- **tubo base:** TK9JGSAZ para água, TUBINTK9 para esgoto (barra de 6 m; 7 m do DN700 para cima);
- **flange:** FA.10/16/25/40 até o DN150, FA.10, FA.16 ou FA.25 acima disso;
- **solda:** 3,14 × DN × R$ 0,285;
- **nº de flanges:** flange-flange 2, flange-ponta/bolsa 1, +1 com aba de vedação;
- **adicional:** R$ 100 no flange-bolsa e no ponta-bolsa com aba; R$ 50 no flange-ponta sem aba e no ponta-ponta com aba;
- **comprimento:** 150 a 6.000 mm (DN700 até 7.000 mm);
- **descrição** no padrão da PAM: `TUBO TFL.10 600 500`, `TUBO TFPAV.16 300 1000`, `TUBO TCL 200 2000`.
- Os preços saem da **tabela PAM vigente** (na modalidade CIF/FOB do orçamento). Conferido: TFP DN80 de 350 mm = R$ 328,24, igual à planilha.

## Importar lista de itens (aba "Importar planilha")
- `.xlsx` ou `.csv` com **DESCRIÇÃO** e **QTD** (obrigatórias). Opcionais: UN, CUSTO (com IPI), CÓDIGO, IPI, APLICAÇÃO.
- **Código** (ou descrição idêntica) da tabela PAM/Angolini vigente → usa o custo da tabela.
- Senão, usa o **CUSTO** da planilha (item avulso).
- Sem nenhum dos dois → a linha não entra, e o motivo aparece na tela.

## Apagar orçamento feito errado
- Apaga a proposta inteira (todas as versões).
- Não vale para orçamento **aprovado**: nesse caso, marque como cancelado.
- Só quem fez o orçamento, o Gerente ou o Admin apagam.
- Fica registrado na auditoria (o que era e quem apagou).

## Dados carregados
- **284 clientes** da planilha comercial (229 com CNPJ/CPF válido). Relatório em `dados/saida/relatorio-clientes.md` (não versionado).
- **Angolini:** setembro/2026 (1.094 itens, vigente, água e esgoto) e 28/05/2026 (histórico).
