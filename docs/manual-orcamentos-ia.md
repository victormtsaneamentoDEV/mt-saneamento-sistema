# Manual do orçamentista (para agentes de IA)

Como montar, conferir e lançar orçamentos da MT Saneamento no sistema. Escrito a partir do trabalho real com o Victor (propostas RIO+, URBAN, Alphatek, Carioca, Consórcio, Ceres Rialma, Aqua Pernambuco e Grupo Alves da Cunha). **Última atualização: 12/11/2026.**

Leia tudo antes do primeiro orçamento. As regras de preço ficam no banco: se a conta do agente não bater com a do banco, o sistema recusa o item.

---

## 1. O que o Victor costuma pedir

| Pedido | O que entregar |
|---|---|
| "Faz esse orçamento" (lista, print, PDF, foto) | Lista conferida item a item (código, descrição, qtd, custo, multiplicador, preço) **e** o orçamento lançado no sistema, se ele pedir. |
| "Vê se os valores batem" (proposta pronta) | Comparação item a item: preço da proposta × preço do sistema, o multiplicador que a proposta usou e onde está a diferença. |
| "Junta essas duas" | Uma lista só, sem itens repetidos e na ordem: primeiro a proposta, depois os itens novos. |
| "Faz no sistema para eu ver" | O orçamento criado **no nome dele**, em rascunho, com os mesmos valores da proposta (seção 6). |
| "Onde foi o erro?" | Refazer a conta de quem montou até reproduzir o número exato, e então apontar o passo errado (seção 8). |

Responda sempre em português simples. O Victor é de vendas, não programador.

---

## 2. Onde estão os custos

| Fonte | O que é | Como achar |
|---|---|---|
| **Tabela PAM** (Saint-Gobain) | Tubos, conexões, válvulas e flanges de ferro fundido. Há duas tabelas, **CIF** (entregue em Cuiabá) e **FOB**. | `tabelas_vigentes` (a mais recente por marca + modalidade) → `tabelas_preco_itens`. Use `preco_com_ipi`. |
| **Tabela Angolini** | Conexões e luvas (ex.: LUVA CORRER FD JM). Só tem **FOB**. | Mesma forma, marca ANGOLINI. |
| **Estoque** | Produtos cadastrados (anéis, parafusos, colar de tomada, hidrômetros, ventosas VTF…). | `estoque_valorizado.valor_unitario` (custo com IPI) e `produtos` (multiplicador próprio, alíquota de IPI). |
| **Tubo fabricado** | Tubo sob medida (flange-flange, flange-ponta…). | Cálculo próprio (seção 4). |
| **Fanuel** | Junta Gibault, junta de desmontagem travada (JDTA), colares, luvas e outras peças de FoFo. **Sem impostos.** | Tabela 2026 **importada no sistema** (608 itens): aparece na busca do orçamento, já sem IPI. |
| **Parafusos MSM** | Conjunto parafuso + 1 porca + 2 arruelas. | Estoque do sistema (mesmo custo da aba "PARAFUSOS - MSM" da planilha BASE). |
| **Avulso** | Tudo que não está em nenhuma fonte (niple, registro de bronze, manômetro, ventosa roscada 1"…). | Custo informado pelo Victor ou pelo fornecedor. |

### Regra de fornecedor: qual tabela usar para cada item (Victor, 12/11/2026)

| Item | Fornecedor |
|---|---|
| Conexão com flanges (FF) **até DN 300, PN10** | **PAM** |
| Conexão **acima de DN 300** | **Angolini** |
| Conexão **PN16 acima de DN 200** | **Angolini** |
| **Válvula gaveta** | **PAM** |
| **Tubo até DN 700 (inclusive)** | **PAM** |
| **Tubo acima de DN 700** (800, 900, 1000…) | **Angolini** |
| **Toco** = tubo flange-flange de **25 a 50 cm** | É **conexão**: segue as regras de conexão acima |

- Exemplos:
  - curva FF PN10 DN 250 → PAM;
  - tê FF PN10 DN 800 × 200 → Angolini;
  - redução FF PN16 DN 250 → Angolini;
  - toco DN 800 × 0,50 → Angolini;
  - tubo flangeado DN 800 × 1,40 → Angolini.
- **Angolini é sempre sem IPI** (Victor, 12/11/2026): o custo é o preço **sem IPI** da tabela (ou a coluna PREÇO da aba de tubos) e o item vai com **IPI 0**, que sai "–" na proposta. O sistema já faz isso sozinho ao adicionar um item da Angolini pela busca, pela importação ou pela IA (`apps/web/src/lib/custo-tabela.ts`).
- Na Angolini, as descrições são por extenso, como `TE FD FFF10 DN 800 X 200`, `EXTREMIDADE PF C/AV DN 800 X 0.70` e `FLANGE AVULSO FD S/ROSCA PN10/16/25 DN 800`. A tabela Angolini é só FOB.
- **Se o item não existir na tabela do fornecedor certo** (ex.: a Angolini não tem tubo flangeado nem toco DN 800 na tabela de 09/2026), **não troque de fornecedor em silêncio**. Faça uma estimativa (ex.: tubo fabricado com o K9 da PAM + flange da Angolini) e **avise que é estimativa e que falta a cotação da Angolini**.
- **Tubo e toco Angolini acima de DN 700 (com flanges): calcule por metro** (ensinado pelo Victor em 12/11/2026). A fonte é a aba **"TUBOS - ANGOLINI Esgoto"** ("TOCO TUBO K9") da planilha comercial do Drive.
  - Para cada DN há três linhas:
    - linha do DN: coluna B = **R$ por metro** do tubo (DN 800 = 6.586; DN 900 = 7.575);
    - linha **FF**: B = 2 flanges, C = usinagem;
    - linha **PF**: o mesmo, com 1 flange.
  - Converta o comprimento do cliente para **metros** (coluna "L"). Ex.: 1.810 mm → 1,81.
  - Fórmula: **PREÇO = R$/m × L + flanges (B) + usinagem (C) × 1,3**. A coluna C/IPI da planilha não se usa: a Angolini é sem IPI.
  - No sistema, o custo é o **PREÇO (sem IPI)**, lançado como item avulso da Angolini, material FF, **IPI 0** e **multiplicador × 1,6** (padrão desde 13/11/2026, pedido do Victor; antes era × 1,2 como a coluna M da planilha). É sobre o PREÇO sem IPI, porque a Angolini é sem IPI.
  - Ex.: DN 800 FF, L = 1,40 m → custo 18.238,51 → venda R$ 29.182.
  - **Não** use a fórmula de tubo fabricado MT (K9 PAM + flange + solda × 1,05) para esses tubos.
- **DN 700 é PAM** (Victor, 12/11/2026): tubo DN 700 sai como fabricação nossa (K9 PAM + flange + solda × 1,05, × 1,4). Em peça longa a PAM fica bem mais barata que a Angolini (DN 700 FF 4 m: PAM R$ 31.008 × Angolini R$ 36.353).
- Acessórios (arruelas de borracha com alma metálica ABMF, tampões PAMREX) não entram na regra de conexões: use a PAM. **Parafusos não:** use o conjunto MSM do estoque, e não o kit PBFW da PAM (veja "Parafusos" abaixo).

### Fanuel (Muriaé/MG): tabela 2026 em PDF, recebida em 12/11/2026

- Os preços da Fanuel são **sem impostos**. Desde 12/11/2026 a tabela inteira está no sistema: procure na busca do orçamento (ex.: "gibault ff 200", "desmontagem 150") e escolha a linha **FANUEL**. O sistema já põe custo = preço da tabela, **IPI 0**, × 1,5 (igual à Angolini). Não precisa mais lançar como avulso.
- **Junta Gibault é sempre da Fanuel** (Victor, 12/11/2026). Não use a JGINBR da PAM.
- **Junta de desmontagem travada axialmente (JDTA) é sempre da Fanuel** (Victor, 12/11/2026).
  - Só use a **Angolini** quando o item existir apenas lá, por exemplo **PN16, PN25 ou PN16/25** em DN que a Fanuel não tem.
  - Não use a JDTA da PAM.
- Frete CIF só para as capitais RJ, SP e BH, em compras acima de R$ 1.500. Contato: fanuel@fanuel.com.br / Fabio@fanuel.com.br, tel. (32) 3722-1971.
- A tabela ainda **não está importada no sistema**: use os valores abaixo ou o PDF.

| Item Fanuel 2026 | DN e preço (R$) |
|---|---|
| **Junta Gibault p/ tubo FF e DeFoFo** | 50: 147,60 · 60: 152,15 · 75: 146,03 · 80: 157,53 · **100: 199,82** · 125: 291,92 · 125×150: 398,35 · 150: 333,75 · **200: 468,31** · 250: 603,43 · 300: 797,88 · 300×350: 1.297,19 · 350: 1.291,52 · 400: 1.557,18 · 450: 1.755,45 · 500: 1.976,66 · 600: 3.548,93 · 700: 5.570,25 · 800: 11.164,64 |
| Junta Gibault p/ tubo FC/CA | 50 CL20/30: 135,07 · 60: 158,12 · 75 CL20: 158,65 · 75 CL30: 153,90 · 100 CL20: 196,15 · 100 CL30: 217,41 · 125: 291,55 · 150: 345,00 · 200: 483,69 · 250 CL15: 787,73 · 250 CL20: 792,23 · 300: 1.289,98 · 350: 1.283,26 · 400: 2.084,69 |
| Junta Gibault FF e DeFoFo **longa** | 50 (12 cm): 194,88 · 75 (12 cm): 216,59 · 100 (13 cm): 258,90 · 100 (20 cm): 379,45 · 150 (16 cm): 439,39 · 150 (30 cm): 748,76 · 200 (18 cm): 610,84 · 200 (30 cm): 1.212,97 · 250 (20 cm): 974,73 · 300 (20 cm): 1.026,06 · 400 (20 cm): 1.784,60 · 500 (20 cm): 2.356,54 |
| Junta de desmontagem travada axialmente | 50/75/80/100/150 PN10/16: 686,74 / 738,04 / 829,47 / 1.071,13 / 1.672,01 · 200 PN10: 2.325,13 · 250: 3.481,18 · 300 PN10: 4.023,27 · 300 PN16: 5.447,79 · 400 PN10: 8.171,10 · 400 PN16: 10.749,79 · 500 PN10: 10.109,49 · 600 PN10: 23.512,61 |
| **Parafuso com porca** | 16×80: 13,31 · 20×90: 18,46 · 20×100: 19,72 · 24×100: 51,32 |
| Flange avulso | 50 a 100 PN10/16: 109,14 a 135,29 · 150 PN10/16: 208,77 · 200 PN10: 313,73 · 200 PN16: 341,73 · 250: 501,51 · 300: 584,32 · 350: 587,82 · 400: 868,89 · 500: 1.054,34 · 600 PN10: 1.908,66 |
| Flange cego | 100: 174,15 · 150: 269,66 · 200: 478,18 · 300: 817,58 · 350: 1.086,27 · 400: 1.135,64 · 450: 1.439,21 |
| Extremidade ponta/flange | 50 a 150 PN10/16: 476,12 a 623,36 · 200 PN10: 799,63 · 250: 1.433,52 · 300: 1.972,10 · 400 PN10: 3.177,69 · 500: 6.171,69 · 600: 7.095,77 · 700: 8.978,18 |
| Colar de tomada p/ FF, FC e DeFoFo (saída 1/2" e 3/4"). **Já está no estoque do sistema** com estes custos (1" = × 1,10), IPI 0 | 50: 29,33 · 75: 32,62 · 100: 37,61 · 150: 57,97 · 200: 74,84 · 250: 93,31 · 300: 142,28 · 400: 238,48 · 500: 364,28 · 600: 549,44 (saída de 1" a 4": consultar) |
| CAP JGS | 50: 108,26 · 75: 157,43 · 100: 206,99 · 150: 331,91 · 200: 487,74 · 300: 1.090,88 · 400: 2.236,49 |
| Luva de correr JM | 100: 600,51 · 150: 840,38 · 200: 1.108,42 · 300: 1.996,71 · 400: 3.138,51 · 500: 4.429,61 · 600: 6.450,81 · 700: 8.283,06 · 800: 16.421,50 · 900: 24.725,56 |

A tabela também tem: colares para PVC/PBA e padrão COPASA, Gibault adaptadoras (FC × PVC, FF × PVC, FC × FF, longas), luva de correr JE e JM LG, luva tripartida, curvas JGS e com flanges, reduções (ponta-bolsa e com flanges), adaptador FF × PBA, extremidades bolsa/flange, flange avulso com acessórios, tês (bolsas, flanges, bolsa e flanges), junta adaptável, junção Y flangeada, cruzeta, ventosa tríplice função, válvula de retenção portinhola, hidrante, curva dissimétrica, grelhas, tampões e ralo abacaxi. Todos esses itens também estão na busca do orçamento (marca FANUEL).

### Parafusos (marcas MSM e FP) — Victor, 12/11/2026

- **Todo parafuso é um conjunto: parafuso + 1 porca + 2 arruelas**, que é o padrão do kit da MT. O custo da MSM já é do conjunto. Quando o cliente pedir "parafuso com porca" ou "conjunto de parafusos", use o nosso, e na descrição escreva "C/ 1 PORCA E 2 ARRUELAS".
- **MSM** (está no estoque do sistema, com o mesmo custo da aba "PARAFUSOS - MSM" da planilha BASE): 16×80 R$ 7 · 20×90 R$ 13 · 20×100 R$ 14 · 24×110 R$ 21 · 27×120 R$ 27. **Venda × 1,6** (multiplicador próprio do produto; antes de 12/11/2026 era × 2).
- **Medida por DN:** DN 50 a 100 → 16×80 · DN 150 a 250 → 20×90 · DN 300 e 350 → 20×100 · DN 400 a 500 → 24×110 · DN 600 → 27×120. Para DN 700 ou mais (M30, M33…) não temos: peça o preço ao Victor.
- **Quantidade por flange:** DN 50 = 4 · DN 80 a 200 = 8 · DN 250 e 300 = 12 · DN 350 e 400 = 16 · DN 450 a 600 = 20.
- **FP:** ainda não temos tabela. Peça ao Victor.

**Escolha da tabela:** a proposta diz CIF ou FOB. Se for CIF, use a PAM CIF; se for FOB, a PAM FOB. A Angolini é sempre FOB. O campo **Custo PAM** do orçamento precisa ficar igual.

**Nunca use itens com XP ou SP no código** (ex.: `CLCRJM_SP`, `FC.10XP`). São versões especiais e o sistema esconde da busca. Se só existir a versão SP, avise.

**Tabela antiga:** quando um valor não bate com a tabela atual, procure nas tabelas antigas (`tabelas_preco` por `emitida_em`). Foi assim que se descobriu que a luva LCRJM 200 da Ceres vinha da Angolini de 05/2026 × 1,2.

---

## 3. Regra de preço (a mesma do banco)

```
preço unitário (com IPI) = ARREDONDAR PARA CIMA( arredondar_4_casas( custo_com_IPI × multiplicador × (1 − desconto) ) )
```

- **Arredonda sempre para cima, em reais inteiros:** 737,63 vira 738,00.
- O arredondamento de 4 casas vem **antes** do arredondamento para cima. Por isso 91,3333 × 1,5 = 136,99995, que arredonda para 137,0000 e fica R$ 137. Já 91,3334 × 1,5 = 137,0001 vira **R$ 138**.
- **Multiplicadores:**

  | Caso | Multiplicador |
  |---|---|
  | Padrão | **1,5** (configuração `multiplicador_padrao`) |
  | Tubo fabricado | **1,4** (configuração `multiplicador_fabricado`) |
  | Anéis (ABF, com alma, junta mecânica) | **2**, próprio do produto, e não muda com o "multiplicador para todos" |
  | **Parafusos** (conjunto c/ porca e 2 arruelas) | **1,6**, próprio do produto (Victor, 12/11/2026), e não muda com o "multiplicador para todos" |
  | Tubo / toco Angolini acima de DN 700 (aba "TUBOS - ANGOLINI") | **1,6** sobre o PREÇO sem IPI (configuração `multiplicador_tubo_angolini`; era 1,2 até 12/11/2026) |
  | Negociado | Qualquer valor por item (já se usou 1,45, 1,35 e 1,33) |

- **Desconto:** de 0% a **5%**, só número inteiro, por item ou para todos. O banco recusa mais que 5%. Se precisar de mais, baixe o multiplicador.
- **Margem** que o sistema mostra = (preço − custo) ÷ custo. É acréscimo sobre o custo: ×1,5 = 50%. **Não** é % do preço de venda e **não** desconta impostos da venda (ICMS, PIS, COFINS) nem frete.

**IPI (só muda a divisão "sem IPI + IPI" no PDF, o preço com IPI é o mesmo):**

| Item | IPI |
|---|---|
| Tubos e conexões | 3,25% |
| Parafusos | 6,5% |
| Anéis de borracha | 5,2% |
| Válvulas, ventosas, hidrômetros, medidores, filtros, volantes | 0% |
| Avulso | Informado. Itens de revenda sem IPI (FG, bronze, manômetro): 0 |

---

> **Atualização 16/11/2026 (Victor):** o DIFAL **não entra mais no preço** em nenhum caso. O campo "Cliente é contribuinte de ICMS?" só muda o ICMS: **contribuinte → sem ICMS (3%) no preço; não contribuinte ou não informado → com ICMS.** O texto abaixo sobre DIFAL ficou só como histórico.

## 3.1 DIFAL e resultado líquido (Marco e Victor, 13/11/2026)

**Sempre pergunte (ou descubra) duas coisas:** o cliente é **contribuinte de ICMS**? E para **qual estado** vai a mercadoria (UF de entrega)?

- No cabeçalho do orçamento (bloco **Cliente**, logo abaixo do CNPJ/IE): campo **"Cliente é contribuinte de ICMS?"** — não sai na proposta e fica guardado no cadastro do cliente (o próximo orçamento dele já vem preenchido). Também aparece ao cadastrar cliente novo. Com entrega fora de MT e o campo em branco, o quadro do resultado avisa.
- **Não contribuinte + entrega fora de MT:** a MT paga o DIFAL e repassa no preço. DIFAL = ICMS interno do estado de destino − 12% (interestadual de MT). Ex.: PE 20,5% − 12% = **8,5%**.
  - Entra **por dentro** em todos os itens: preço = custo × multiplicador × (1 − desconto) **÷ (1 − DIFAL)**. Ex.: R$ 1.500 → R$ 1.640 com 8,5%.
  - O banco faz isso sozinho ao salvar o cabeçalho; não mexa no multiplicador para "embutir" DIFAL.
- **Contribuinte, não informado ou entrega em MT:** DIFAL zero (quem paga é o cliente).
- **Cliente contribuinte de ICMS (16/11/2026):** o **ICMS sai do preço** (e do resultado): os encargos ficam sem os 3% de ICMS. Não contribuinte ou não informado: ICMS continua.

**Resultado líquido** (quadro no topo do orçamento, só na tela, nunca no PDF), tudo sobre o valor da nota de venda:

| Desconto | Quanto |
|---|---|
| PIS | 0,65% |
| COFINS | 3% |
| ICMS | 12% com redução de 75% = **3%**, para todos os produtos |
| IPI (custo da MT) | 3,25%; **parafuso 6,5%**; **válvulas, registros, tampas/tampões, anéis, arruelas e peças galvanizadas sem IPI** |
| Frete | **10% só quando o frete é CIF**; FOB = 0 |
| Despesas da empresa | 10% fixo |
| DIFAL | o percentual do DIFAL, quando houver (já está no preço) |
| Comissão do vendedor | padrão 2% (campo no cabeçalho: 0, 1, 2 ou 3%) |

**Encargos e lucro de 10% somados no preço (Victor, 13/11/2026):** o lucro líquido é **sempre 10% da nota**. Em todo orçamento novo, preço = custo × multiplicador × (1 − desconto) **÷ (1 − encargos)**, com encargos = PIS + COFINS + ICMS efetivo + IPI do item + despesas + frete (CIF) + DIFAL + **comissão do vendedor (padrão 2%; 1% cliente que já compra, 3% margem boa)** + **lucro 10%**, e **multiplicador 1** (só mude à mão para cobrar mais num item específico). Ex. CIF, contribuinte, conexão com IPI: 0,65 + 3 + 3 + 3,25 + 10 + 10 + 2 + 10 = **41,9%** → curva de custo 6.780 ÷ 0,581 = **R$ 11.670**. Desconto (até 5%) continua e reduz o lucro. Chave no cabeçalho: **"Somar impostos, frete, despesas e lucro de 10% nos preços"** — ligada em todo orçamento novo; os anteriores a 13/11/2026 ficaram desligados.

Cores: prejuízo vermelho; abaixo da meta (10%) amarelo; a partir da meta verde. Os percentuais ficam em **Mais → Impostos e custos** (só o admin altera).

## 4. Tubo fabricado (sob medida)

```
custo = ( K9_R$/m × comprimento_mm ÷ 1000
        + (flange_avulso + solda) × qtd_flanges
        + adicional ) × 1,05
```

| Parte | Valor |
|---|---|
| **K9 R$/m** | `preco_com_ipi` de `TUBO TK9JGSAZ <DN> 6000` (água) ou `TUBO TUBINTK9 <DN> 6000` (esgoto). **Esse preço já é por metro: não divida por 6.** |
| **Flange avulso** | `FLANGE-AVULSO FA.<PN>_SP <DN>`. Para DN ≤ 150, use `FA.10/16_SP`. Aqui o SP é o certo, porque é a peça usada na fabricação. |
| **Solda** | 3,14 × DN × 0,285 |
| **Qtd. flanges** | flange-flange 2; flange-ponta ou flange-bolsa 1; ponta-ponta 0; +1 se tiver aba de vedação |
| **Adicional** | R$ 50 no flange-ponta sem aba e no ponta-ponta com aba; R$ 100 no flange-bolsa e no ponta-bolsa com aba; nos outros, 0 |
| **Fator de fabricação** | × 1,05 |
| **Multiplicador** | 1,4 |

Cada parte (flange + solda, e o total) é arredondada a 4 casas, como no código (`packages/regras/src/tubos.ts`).

**Descrição** no padrão PAM: `TUBO TFL.10 300 1200`, `TUBO TFP.10 250 1400`, `TUBO TFJGS.16 200 2000`, `TUBO TCL 200 2000`. Com aba: `TFLAV`, `TFPAV`. DN ≤ 150 leva `.10/16`. O comprimento vai de 150 a 6.000 mm (DN 700: até 7.000).

Material: `FF` quando tem flange, `FFD` quando não tem.

**Exemplo (Ceres, PAM CIF 09/2026):** TFL.10 300 × 1200
- K9 300 = 709,947/m → 1,2 m = 851,94
- Flange FA.10_SP 300 = 352,7846; solda = 268,47 → flange com solda = 621,2546; × 2 flanges = 1.242,51
- Adicional: 0
- (851,94 + 1.242,51) × 1,05 = **custo 2.199,1679** → × 1,4 = **R$ 3.079**

---

## 5. Como ler o pedido do cliente

1. Separe cada linha em **item + DN + quantidade + aplicação**. Água é o padrão; use esgoto só quando o pedido disser esgoto ou reúso.
2. Traduza para o código da tabela:

| Pedido | Busca |
|---|---|
| curva 90° bolsas | `C90JGS 200` (45°: C45JGS; 22°: C22JGS; 11°: C11JGS) |
| curva com flanges | `C90FF.10 200` / `C45FF.10 250` |
| tê bolsas / tê redução / tê flanges | `TJGS 200 200` / `TJGS 200 100` / `TFF 200 200` |
| luva / luva de correr | `LJGS 200` / `LCRJM 200` (na Angolini: "LUVA CORRER FD JM DN 200") |
| redução ponta-bolsa / flanges | `RPBJGS 200 100` / `RFF 200 150` |
| flange cego | `FC.10 300` (FLANGE-CEGO) |
| junta de desmontagem (JDTA) / junta Gibault | **Fanuel** (pela busca, linha FANUEL; sem IPI) |
| extremidade flange-bolsa, toco | `EFJGS 200`, `TOF 100 250` |
| válvula gaveta Euro 23 flangeada / Euro 25 bolsas | `R23F 200` / `R25BJGS 200` |
| anel, parafuso, colar | `ANEL ABF DN 200`, `PARAFUSO 16/80` (conjunto MSM), `COLAR TOMADA FFD DN 300 X 1"` |
| arruela de borracha com alma metálica (junta p/ flange) | `ABMF 200` (PAM) |
| tubo em barra (6 m) | `TK9JGSAZ 200 6000`, vendido **por metro**: 10 barras = 60 M |
| tubo sob medida (TFL, TFP, "carretel", "toco") | Tubo fabricado (seção 4) |

3. **K7 em DN ≤ 100 vira K9** (regra do sistema).
4. Em listas de projeto (tipo C43–C48), a coluna "material" ajuda: `F°DÚCTIL` = FFD, `AÇO GALV.` = FG, `BRONZE`.
5. O que não existe em nenhuma fonte vira **avulso**. Nunca invente código, custo ou descrição. Peça o custo ao Victor.

---

## 6. Lançar no sistema

### Pela tela (o caminho normal, para qualquer agente)
1. **Orçamentos → Novo** → buscar o cliente pelo nome ou CNPJ (ou "+ Cadastrar cliente novo") → "começar orçamento".
2. Itens, nas abas:
   - **Tabelas/estoque:** buscar pelo código (seção 5), escolher, informar a quantidade, Adicionar.
   - **Tubo fabricado:** DN, extremidades, aba, PN, comprimento em mm, quantidade.
   - **Item avulso:** descrição, unidade, **custo com IPI**, IPI %.
   - **Importar planilha:** xlsx ou csv com colunas DESCRIÇÃO, QTD, UN e, se houver, CUSTO, CÓDIGO, IPI, APLICAÇÃO. Código que existe na tabela vira item de tabela; o resto vira avulso.
   - **Montar com IA:** cola o pedido e a IA sugere. Confira tudo antes de adicionar.
3. **Cliente, entrega e condições** (rodapé do PDF):
   - Obra, cidade e UF.
   - **Custo PAM** (CIF/FOB), **validade** (dias), **prazo de entrega**, **condição de pagamento** (há botões prontos: à vista, 30 dias, entrada + 30/60…) e **frete**.
   - Clique em **Salvar cliente e condições**.
4. **Anotação interna: deixe em branco.** O campo é da equipe e o agente não escreve nele (pedido do Victor em 12/11/2026).
5. Prazo por item: "Entrega para todos" (dias ou IMEDIATO).
6. O sistema grava descrições e dados do cliente em **MAIÚSCULAS**. No PDF tudo sai em maiúsculas (menos e-mail) e as descrições saem **sem "DN"/"PN"** antes do número ("PN10 DN 150" vira "10 150"). Escreva a descrição completa: o PDF limpa sozinho.

### Multiplicador e desconto (cuidado: foi a causa de um erro real)
- **"Desconto para todos" → Aplicar desconto:** muda **só o desconto**. Cada item mantém o seu multiplicador, então o preço **sempre baixa**.
- **"Multiplicador para todos" → Aplicar multiplicador:** troca o multiplicador de todos os itens (menos anéis e parafusos) e mantém o desconto de cada um. Se houver itens com multiplicador negociado, o sistema pergunta antes. **Não use para dar desconto.**
- **Por item:** abra o item, mude multiplicador e/ou desconto e clique em Salvar item.

### Reproduzir uma proposta pronta, com os mesmos valores
- **Item de tabela, estoque ou fabricado:** multiplicador do item = preço ÷ custo, com 8 casas, cortando (não arredondando). Confira que `ARRED.CIMA(custo × mult)` dá o preço exato; se passar, tire 0,00000001.
  - Exemplo: flange 800 ÷ 551,7061 = **1,45004740**.
- **Avulso sem custo conhecido:** custo = preço ÷ 1,5, cortado em 4 casas e conferido. Registro R$ 137 → **91,3333** (não 91,3334). Tê R$ 29 → 19,3333. A margem desses itens fica "de mentira" (50%): avise o Victor.
- **Valor que não bate com a tabela atual** (ex.: luva mais barata que o custo): lance com o **custo atual** e o preço da proposta. A margem negativa aparece em vermelho e serve de alerta. Não "ajuste" o custo para esconder.

### Pelo banco (só agente com acesso técnico e com pedido explícito do Victor)
- **Dono:** o orçamento fica no nome de quem pediu (ou de quem o Victor mandar, ex.: "no nome do Marco"). Victor Monteiro (admin) = `e7c76f8e-9885-429a-bd17-a3761c36b594`; Marco Antônio (vendas) = `603e8eb1-b320-4b37-b217-6546eb9b4a23`. Vendedor que não é usuário do sistema (ex.: "Paulo Araujo" na proposta) **não** vira dono.
- Rode como o usuário, para valerem número, permissões e histórico: `set local role authenticated` + `set_config('request.jwt.claims', '{"sub":"<id>","role":"authenticated"}', true)` → `select public.criar_orcamento(<cliente_id>)` → `update orcamentos` (obra, condições) → `insert orcamento_itens`.
- **Primeiro sempre com `rollback`** para conferir número, itens e total. Só depois troque por `commit`.
- O histórico (auditoria) vai mostrar o nome do usuário. Diga isso ao Victor.

---

## 7. Conferir uma proposta pronta (passo a passo)

Para cada item:
1. Ache o custo atual (seção 2) e calcule o preço do sistema (×1,5, fabricado ×1,4).
2. Calcule o **multiplicador que a proposta usou** = preço da proposta ÷ custo atual.
   - Deu 1,45 ou 1,50 redondo: bate, só muda o multiplicador.
   - Deu um número estranho (0,91, 2,6…): o custo está errado. Teste a tabela antiga, o preço por metro do K9 (não dividir por 6) e um fornecedor diferente.
3. Some e compare os totais.
4. Aponte os riscos:
   - **Preço abaixo do custo** (margem negativa).
   - **Margem baixa** (amarelo, abaixo de 30%) em venda CIF.
   - Custo vindo de **tabela vencida** (fornecedor reajustou).
   - Item **sem preço** na tabela (só existe XP/SP).

**Formato da resposta (tabela):**

| # | Item | Custo hoje | Sistema | Proposta | Situação |
|---|---|---|---|---|---|
| 1 | Flange cego FC.10 DN 300 | 551,71 | 828 (×1,5) | 800 | ✅ ×1,45 |
| 4 | Luva LCRJM DN 200 | 1.323,72 | 1.986 | 1.209 | ❌ abaixo do custo |

---

## 8. Descobrir onde está o erro de quem montou

Reproduza a conta da pessoa até chegar **no mesmo número, centavo por centavo**. Só então diga o que errou.

**Exemplo real (Ceres, proposta 2.229 do Marco):** a meta era R$ 15.000 e deu R$ 15.008.
- A base sem desconto era R$ 15.708: itens 1–7 = 13.701 e itens 8–13 = 2.007, estes sem desconto.
- Ele aplicou **5,13%** só nos itens 1–7 e arredondou cada item para cima. Isso reproduz os valores dele (759, 2.772…) e o total de **15.008**.
- O desconto certo era 708 ÷ 13.701 = **5,168%**. Como cada item arredonda para cima, **5,2%** fecha exatamente R$ 15.000.
- Também havia erros de planilha: as colunas "sem IPI"/"IPI" não foram atualizadas depois do desconto; nas luvas, a linha da curva foi copiada; o colar estava a R$ 248, quando no sistema é R$ 185.

**Lembretes:**
- O arredondamento para cima, item a item, soma alguns reais no total. Para fechar um valor redondo, teste o desconto em passos de 0,01% até bater.
- O sistema não passa de 5% de desconto. Acima disso, mexa no multiplicador.
- Proposta feita na planilha não aparece no sistema. Procure pelo número ou pelo cliente para saber de onde veio.

---

## 9. Checklist final

- [ ] Todos os itens do pedido estão na lista (conte as linhas: "13 itens").
- [ ] Nenhum item XP/SP (a não ser o flange avulso do tubo fabricado, que é interno).
- [ ] Tabela certa: CIF ou FOB, igual ao "Custo PAM" do orçamento.
- [ ] Fornecedor certo para cada item, pela **regra de fornecedor** (seção 2): conexão > DN 300 ou PN16 > DN 200 e tubo **acima** de DN 700 vão para a Angolini (DN 700 é PAM); toco de 25 a 50 cm é conexão.
- [ ] Parafusos: conjunto MSM do estoque (× 1,6), quantidade = parafusos por flange × juntas. Não use o kit PBFW da PAM (o PBFW.10 800 tem preço errado na tabela: ~R$ 227 por parafuso).
- [ ] Junta Gibault e JDTA da **Fanuel**.
- [ ] Entrega fora de MT: a tabela PAM "CIF" é entregue em **Cuiabá**, então o frete até o destino não está no custo. Avise.
- [ ] Tubo da tabela em **metros**; UN só em números inteiros.
- [ ] Anéis em ×2; **parafusos em ×1,6**; fabricado em ×1,4.
- [ ] Desconto entre 0% e 5%, aplicado com **"Aplicar desconto"**.
- [ ] Margem negativa ou baixa avisada ao Victor.
- [ ] Avulsos com custo de verdade, ou avisados como estimados.
- [ ] Condições preenchidas (validade, prazo, pagamento, frete, obra).
- [ ] **Anotação interna em branco.**
- [ ] Total conferido com a proposta ou a meta, e diferença explicada.

---

## 10. O que nunca fazer

- Inventar item, código, custo ou descrição.
- Usar "Aplicar multiplicador" para dar desconto.
- Escrever na anotação interna.
- Colocar o orçamento no nome de outra pessoa sem pedido.
- Mexer em estoque, custos ou tabelas para "fazer o preço bater".
- Colar dados pessoais do contato (nome, telefone, CPF) na IA. Para ela, use só a lista de itens.
