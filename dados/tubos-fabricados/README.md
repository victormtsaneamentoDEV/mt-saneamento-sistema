# Tubos fabricados — qual lista usar

**Decisão:** a base é a lista **`TUBOS_FABRICADOS_MT_COMPLETO.xlsx` (348 tubos)**. O Victor vai corrigindo o que precisar.

## Por quê
- A lista da planilha unificada (120) tem só 5 tipos genéricos: TFL, TFP, TFJGS, TK9JGS e TCL, em ÁGUA e ESGOTO, DN 80 a 700.
- A COMPLETO tem **todos esses** e mais:
  - as classes de pressão (PN10, PN16, PN10/16, PN10/16/25/40);
  - as versões **AV**: TFLAV, TFPAV, TFJGSAV, TK9JGSAZAV, TCLAV.
- Ou seja, a de 120 é um resumo da de 348.

## Conferência com a tabela PAM (CIF com IPI)
Arquivo completo: [`conferencia-tubos-fabricados.csv`](conferencia-tubos-fabricados.csv). Abre no Excel; o separador é ";".

| Situação | Tubos |
|---|---|
| Custo do tubo base por metro bate com a PAM | **348 de 348** ✅ |
| Custo do flange **diferente** da tabela PAM | **252** ⚠️ |
| Tipo AV sem classe PN (não dá para saber qual flange) | **48** ⚠️ |
| Tudo OK (tipos sem flange) | 48 |

Exemplos do flange (ÁGUA):

| Tipo | DN | Flange na lista | Flange PAM | Diferença |
|---|---|---|---|---|
| TFL PN10 | 300 | R$ 621,25 | R$ 352,78 (FA.10_SP) | +76% |
| TFL PN16 | 300 | R$ 657,51 | R$ 400,71 (FA.16_SP) | +64% |
| TFL PN10 | 600 | R$ 1.526,85 | R$ 989,91 (FA.10_SP) | +54% |

**Pergunta:** o "flange" da lista inclui mais alguma coisa (solda, usinagem, parafusos, outro fornecedor)? Ou está desatualizado?

Até a resposta, o sistema vai:
- calcular o custo do tubo fabricado **a partir da tabela PAM vigente** (tubo base + flange pela classe PN);
- mostrar os 300 marcados como **"a revisar"**, sem bloquear o orçamento.

## Fabricação baixa estoque
Fabricar dá baixa do **tubo base em mm** e dos **flanges em UN** (função `consumoFabricacao` em `packages/regras`).

| Tipo | Flanges por tubo | Adicional |
|---|---|---|
| TFL | 2 | — |
| TFLAV | 3 | — |
| TFP | 1 | R$ 50 |
| TFPAV | 2 | — |
| TFJGS | 1 | R$ 100 |
| TFJGSAV | 2 | R$ 100 |
| TK9JGSAZ | 0 | — |
| TK9JGSAZAV | 1 | R$ 100 |
| TCL | 0 | — |
| TCLAV | 1 | R$ 50 |
