# Fase 3 (parte 1) — Tabelas de preço da PAM (10/11/2026)

## Como manter atualizado
Quando a PAM mandar tabela nova:
1. Abra **Mais → Tabelas de preço** e toque em **Importar tabela**.
2. Escolha o `.xlsx` da PAM ("TP GOMES ARAÚJO E CIA … CIF-MT" ou "… FOB-MT").

O sistema faz o resto sozinho:
- descobre **CIF ou FOB** pela "Condição de Entrega" e lê a **data de emissão**, o **registro** e a **validade**;
- converte "PEÇ" em **UN** e o IPI "3,25" em **3,25%**;
- grava **tudo ou nada**: se der erro, nada fica pela metade;
- recusa a **mesma tabela** enviada duas vezes (mesmo fornecedor, modalidade, data e registro);
- deixa de fora as linhas **"Sob Consulta"** (sem preço) e importa uma vez só os **códigos repetidos** que vêm na própria tabela da PAM;
- a tabela de **emissão mais recente** vira a **vigente** de cada modalidade, e as antigas ficam como **histórico**;
- mostra **o que mudou** em relação à anterior: subiram, baixaram, novos e saíram, com a variação em %.

Só **Admin, Gerente e Vendas** importam. **Estoque e Logística não veem** preço de fornecedor. Só o **Admin** apaga uma tabela importada por engano.

## Carga inicial
| Tabela | Itens | Origem |
|---|---|---|
| PAM CIF 01/09/2026 (001-002) — **vigente** | 7.244 | arquivo enviado pelo Victor |
| PAM FOB 01/09/2026 (001-001) — **vigente** | 7.244 | arquivo enviado pelo Victor |
| PAM CIF 10/04/2026, 27/02/2026, 30/09/2025, 13/06/2025, 26/02/2025 | ~7.000 cada | abas da planilha grande da MT |
| PAM FOB 26/02/2025 | 7.026 | aba da planilha grande da MT |

- **Total:** 57.158 preços.
- **De 10/04/2026 para 01/09/2026 (CIF):** 5.228 itens mudaram (5.178 subiram, 50 baixaram, média de +2,9%) e 26 são novos.

## O que a planilha grande ainda tem (próximas partes)
- **Angolini set/2026** (água e esgoto). Falta decidir o custo: com IPI ou "CUSTO MT" (−10%).
- **Calculadora de tubo fabricado** (abas TUBOS - PAM e Consulta):
  - flange = flange avulso + solda (perímetro × R$ 0,285/mm);
  - tubo base TK9 (água) ou TUBINTK9 (esgoto);
  - adicional de R$ 50 ou R$ 100 conforme o modelo;
  - acréscimo de 5%.
- **Cotações avulsas** (IVAL, MP Válvulas, CBI anéis).
