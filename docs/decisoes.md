# Decisões — respostas do Victor (10/11/2026)

Legenda: ✅ decidido · ⚠️ decidido, mas os dados mostram algo diferente (confirmar) · ❓ ainda falta

## Preço e IPI
- ✅ **Fórmula (a)**: `preço com IPI = ARRED.PARA.CIMA(custo com IPI × multiplicador)` em reais inteiros; `preço sem IPI = preço com IPI ÷ (1 + IPI)`.
  - **Conferida centavo a centavo** contra a proposta real nº 2 (Brasil Infra, 22/10/26, total R$ 61.040,00) em `regras/test/proposta-real.test.ts`.
- ✅ **Multiplicador editável no item** (desconto). O sistema avisa quando o preço fica abaixo do custo.
- ✅ Arredondamento no **preço unitário**. Total do item = unitário × quantidade.
- ✅ **11/11/2026 — Custos da planilha BASE 2026 (itens fora das tabelas PAM):** parafusos sextavados pela aba PARAFUSOS - MSM (16×80 R$ 7; 20×90 R$ 13; 20×100 R$ 14; 24×110 R$ 21; 27×120 R$ 27 — os do AppSheet eram ~o dobro); cadastro duplicado "PARFUSO 16/80" (custo R$ 6.370 lançado errado) desativado; hidrômetros pela aba LAO (uni/multijato sem conexão; WH = Woltman horizontal com conexão); 45 colares de tomada FANUEL cadastrados (DN 50–600 × 1/2", 3/4" e 1") com custo **sem** o desconto de 7% (o desconto é dado no orçamento; 1" = custo × 1,10). Anéis ABF continuam com o custo da CBI. Tubo fabricado K9: mesma fórmula da aba TUBOS FLANGEADOS, mas o sistema usa a tabela PAM 09/2026 (~3% acima da BASE) e fator 1,05 (a BASE usa 1,02) — mantido 1,05 porque as propostas reais do Marco batem com ele.
- ✅ **11/11/2026 — Desconto e multiplicador geral:** desconto por item de **0% a 5%** (lista; o banco recusa mais que 5%): preço = ARRED.PARA.CIMA(custo × multiplicador × (1 − desconto)). Botão "Multiplicador para todos" (ex.: × 1,35 em pedido grande, como na Carioca) — anéis e parafusos mantêm o multiplicador próprio. **Parafusos × 2** arredondado para cima (como os anéis). Conferência das propostas Alphatek, Carioca e Consórcio: custos do sistema batem; o multiplicador variou por negociação (× 1,35 a × 1,5).
- ✅ **12/11/2026 — Parafusos × 1,6** (antes × 2). O parafuso da MT é um conjunto (parafuso + 1 porca + 2 arruelas, custo MSM). Multiplicador próprio dos 11 produtos de parafuso = 1,6 (`supabase/dados/2026-11-12a_parafusos_mult16.sql`). Os orçamentos abertos com parafuso foram recalculados: Nº 3 (Victor) e Nº 2 (Marco). Anéis continuam × 2.
- ✅ **11/11/2026 — Desconto para todos separado do multiplicador:**
  - **"Aplicar desconto"** muda só o desconto: cada item mantém o seu multiplicador, então o preço sempre baixa.
  - **"Aplicar multiplicador"** muda só o multiplicador e mantém o desconto de cada item.
  - Antes, um botão só ("Aplicar em todos") fazia as duas coisas. Ele voltava itens com × 1,45 / × 1,33 para × 1,5, e o desconto **aumentava** a proposta (caso Ceres Rialma: de R$ 15.645 para R$ 17.254).
  - Na edição de um item, se o multiplicador não for mexido, fica o valor exato guardado (ex.: 1,32822964), não o arredondado de 4 casas da tela.
- ✅ **11/11/2026 (tarde) — Regra de preço FINAL: custo × 1,5; tubo fabricado × 1,4; anéis × 2** (multiplicador do produto). Definida pelo Victor conferindo a proposta URBAN (Marco, 09/11/2026) item a item: curva C22FF 150 404,34 × 1,5 = 607; tubo TFL 150 5800 2.862,27 × 1,4 = 4.008; parafuso 20/90 12,66 × 1,5 = 19 (custo do AppSheet R$ 23,67 estava errado); anel ABF 150 4,10 × 2 = 9. Configurações `multiplicador_padrao` = 1,5 e `multiplicador_fabricado` = 1,4. Substitui o ÷ 0,60 abaixo (a RIO+ tinha saído com ÷ 0,60).
- ~~ **11/11/2026 — Regra de preço é custo ÷ 0,60**~~ (substituída) (= × 1,66666667, margem de 40% sobre a venda), arredondado para cima. Conferido item a item na proposta RIO+ (15/10/2026, tabela PAM CIF 09/2026). Substitui o "× 1,6" do prompt inicial. Multiplicador com 8 casas e arredondamento `ceil(round(x, 4))` para "÷ 0,60" sair exato (432 → 720). Produtos com multiplicador próprio (anéis × 2) não mudam.
- ⚠️ **Base do 1,6:** a aba `Configuracoes` do AppSheet diz *"ROUNDUP(custo **sem** IPI × multiplicador)"*, mas a resposta e o prompt dizem custo **com** IPI. Sigo **com IPI**.
- ⚠️ **IPI.** A resposta foi "uma só para tudo", mas:
  - a tabela PAM traz IPI por item: 3,25% (6.515 itens), 0% (532), 6,5% (130), 5,2% (67), 9,75% (4);
  - o rodapé da proposta já diz "Parafusos 6,5%".

  **Decisão:** padrão global **3,25%** (configurável); o item herda a alíquota da tabela do fornecedor quando existir; o vendedor pode trocar.
- ✅ **Sempre CONSUMO**: o campo sai fixo como "CONSUMO" e o sistema não pergunta.

## Marcas e custo
- ✅ Custo guardado **por produto + marca**.
- ✅ **PAM primeiro**: o orçamento sugere PAM. Outra marca só entra quando a PAM não tem o item (no catálogo ou em estoque).

## Estoque e pedido
- ✅ **Vendido (aprovado) reserva; Enviado dá baixa.**
- ✅ Qualquer pessoa de Vendas pode aprovar.
- ✅ **Responsáveis por etapa são configuráveis** (por equipe, não por pessoa fixa). Padrão inicial:

  | Etapa | Equipe |
  |---|---|
  | Vendido | Vendas |
  | Conferência e Confirmado | Estoque (Leandro) |
  | Pago | Financeiro (Marleia) |
  | Enviado, Rastreio e Entregue | Logística (Anthonyelle, Thayla) |

- ✅ Pagamento: **à vista** ou **entrada + 3 a 12 parcelas**. Não há integração bancária (fora de escopo).
- ✅ Unidades:
  - **tubos controlados em mm**: as tabelas vêm em R$/m e o sistema converte;
  - "PEÇ" da PAM vira **UN**.
- ✅ **Tubos fabricados**: só sob encomenda; o custo usa a tabela PAM. Fórmula da planilha atual: `(CUSTO_M/1000 × L(mm) + FLANGE × QTD_FLANGE + ADICIONAL) × 1,05`. Testada.

## Clientes, proposta, avisos
- ✅ IE: busca do CNPJ grátis + IE digitada + botão do Sintegra da UF.
- ✅ Validade padrão: **5 dias** (vem do AppSheet e da proposta real).
- ✅ Avisos: no app + e-mail + **notificação no celular** (push do PWA).
- ✅ WhatsApp: botão `wa.me` com o link da proposta.
- ✅ Trello: não; tudo fica no sistema.

## Pessoas e acesso
- ✅ Login com **e-mail + senha**, cadastro com celular. O Admin libera cada novo usuário.
- ✅ Papéis:

  | Papel | Quem | Pode |
  |---|---|---|
  | admin | Victor Monteiro | Tudo |
  | gerente | Victor Araújo (chefe/dono) | Tudo de Vendas + custo, margem e dashboard gerencial |
  | vendas | Marco e demais vendedores | Orçar, aprovar, ver custo e margem |
  | estoque | Leandro | Sem custo/margem |
  | financeiro | Marleia | Etapa "Pago" |
  | logistica | Anthonyelle, Thayla | Pedidos a partir de "Confirmado", sem custo |
  | leitura | — | Reservado para o futuro |

## Hospedagem
- ✅ Repositório novo; contas Vercel e Supabase em nome da empresa, **com o Victor como dono**; plano gratuito; domínio próprio só no final.

---

## O que os arquivos enviados mostraram

| Arquivo | Conteúdo útil |
|---|---|
| `Brasil_Infra_22.10.26.pdf` | Modelo real da proposta: A4 paisagem, logo, blocos Oferente/Cliente, 11 colunas, rodapé com 5 observações. Logo extraído em `assets/logo-horizontal.png` |
| `TP GOMES ARAÚJO … FOB-MT 001-001.xlsx` | Tabela PAM FOB de 01/09/2026: **7.248 itens**, cabeçalho na linha 30 (DESCRIÇÃO SAP, FIGURA, CÓD SAP, USINA, Aplicação, NCM, Unid, Peso, ICMS, IPI, R$ s/IPI, R$ c/IPI). Válida até 31/12/2026 |
| `PLANILHA_COMERCIAL_UNIFICADA….xlsx` | Catálogo de orçamento com **4.883 itens** (PAM 1.933, Angolini 1.359, Outras 1.359, Fanuel 169, anéis 54, parafusos 9), **840 sem custo**, **120 tubos fabricados** com regra de consumo (tubo base + flanges), **285 clientes** |
| `TUBOS_FABRICADOS_MT_COMPLETO.xlsx` | **348 tubos fabricados** (T001…), com custo/m, flange, qtd. de flanges e adicional |
| `VENDAS_MT_SANEAMENTO_APPSHEET.xlsx` | Configurações (1,6; IPI 3,25%; validade 5 dias), 8.693 preços PAM/Angolini com custo CIF e FOB **sem IPI**, 284 clientes |

**Consequência no modelo de dados:** existem dois universos.
- **Catálogo para orçar:** ~5 mil itens das tabelas dos fornecedores.
- **Itens com estoque:** ~535, da Google Sheet do AppSheet.

O produto ganha a marcação "controla estoque". Assim dá para orçar qualquer item da tabela sem poluir o estoque.

## Respostas da 2ª rodada (10/11/2026)
- ✅ **Numeração por vendedor.**
  - Cada vendedor tem a sua sequência.
  - Todos começam com o contador em 0, então a 1ª proposta é a nº 1.
  - O Admin ajusta o ponto de partida de cada um quando souber onde cada um está.
  - O número fica único por vendedor (vendedor + número + versão).
- ✅ **Fabricação baixa estoque**: tubo base (mm) e flanges (UN).
- ✅ **"Pago" = entrada recebida.** As parcelas ficam anotadas no pedido, com valor, vencimento e data de recebimento.
- ✅ **REPOR = saldo igual ou abaixo do mínimo** (≤ 5).
- ✅ **Tubos fabricados**: base = lista COMPLETO (348). Veja [`dados/tubos-fabricados/README.md`](../dados/tubos-fabricados/README.md).
- ✅ Repositório `mt-saneamento-sistema` criado. O acesso à Google Sheet será liberado pelo Victor.

## ❓ Ainda falta
1. **Flange dos tubos fabricados:** o valor na lista é 54% a 76% maior que o flange avulso da PAM. O que entra nesse valor?
2. **Tipos AV** (TCLAV, TK9JGSAZAV …): qual peça é o "flange" deles?
3. **Arquivos:**
   - link da Google Sheet do estoque;
   - ORÇAMENTOS - NOVO MODELO - MARCO - 2.xlsx;
   - tabela PAM CIF;
   - tabela Angolini atual.
4. **Supabase e Vercel:** criar as contas com o e-mail da empresa (passo a passo no README).


## 13/11/2026 — DIFAL e resultado líquido

- Cliente não contribuinte de ICMS com entrega fora de MT: DIFAL (interna do destino − 12%) embutido "por dentro" em todos os preços do orçamento. Coluna `orcamento_itens.difal`; o gatilho `item_aplicar_difal` recalcula o preço; a regra `preco_regra` passou a dividir por (1 − difal). Campo `orcamentos.cliente_contribuinte` (null = não informado → sem DIFAL).
- Resultado líquido no orçamento (só tela): PIS 0,65%, COFINS 3%, ICMS 12% com redução de 75%, IPI 3,25% (parafuso 6,5%; válvulas, tampas, anéis e galvanizados sem IPI), frete 10% só CIF, despesas 10%. Comissão fora por enquanto. Configuração `resultado_liquido` e `icms_interno_uf` (Mais → Impostos e custos). Alíquotas internas por UF a conferir com a contabilidade.
- Encargos no preço (13/11/2026, Victor: "as % têm que ir em cima do valor total"): `orcamento_itens.encargos` = PIS + COFINS + ICMS efetivo + IPI do item + despesas + frete (CIF) + DIFAL, somados por dentro; `preco_regra` = ceil(round(custo × mult × (1 − desconto) ÷ (1 − encargos), 4)). Chave `orcamentos.encargos_no_preco` (padrão true; orçamentos existentes em 13/11 ficaram false). `nova_versao_orcamento` passou a copiar `cliente_contribuinte` e `encargos_no_preco`.
- Lucro fixo de 10% da nota (13/11/2026): `meta_lucro` entra nos encargos; item novo em orçamento com a chave nasce com multiplicador 1 (cópia de versão mantém, via `mt.copiando_versao`). Ligar a chave põe multiplicador 1 em todos os itens; desligar volta ao multiplicador do orçamento. Desconto continua.
- Comissão do vendedor (13/11/2026): `orcamentos.comissao` (padrão 2%; 0/1/2/3% no cabeçalho), somada nos encargos do preço e mostrada no resultado líquido.
- Cliente contribuinte de ICMS (16/11/2026, Victor): o ICMS sai dos encargos do preço e do resultado líquido. Confirmar com a contabilidade que a MT não paga esse ICMS nessas vendas.

## 16/11/2026 — DIFAL fora do preço; contribuinte só tira o ICMS

- Victor: "se a pessoa for contribuinte tiraria o ICMS e se não for deixaria". O DIFAL não entra mais no preço em nenhum caso (`item_aplicar_difal` grava `difal = 0`; migração `20261116000034_sem_difal_no_preco.sql`).
- O campo "Cliente é contribuinte de ICMS?" só muda o ICMS: contribuinte → sem ICMS nos encargos; não contribuinte ou não informado → com ICMS (12% com redução de 75% = 3%).
- A tabela de ICMS por estado e o ICMS interestadual saíram da tela Mais → Impostos e custos, mas continuam guardados na configuração.
- O multiplicador do produto só vale em orçamentos sem a chave "Somar impostos… nos preços"; nos novos, todo item nasce com multiplicador 1.

## 16/11/2026 — Custo do estoque acompanha a tabela PAM nova

- Victor: "se tiver as informações dos itens na planilha nova, pode usar; sempre mantenha os valores da planilha atualizada" e "tudo que tem XP e SP a gente não usa".
- 316 produtos passaram a ter o custo da tabela PAM CIF 01/09/2026 (antes: BASE 2026/Cadastrobase, que era a tabela de 26/02/2025 com 10,47% de desconto). Ligação pelo código PAM; quando o código mudou, ficou a versão sem "C" na frente (código com "E"), sem XP/SP e com PN 10; VRPUS35_NBR → revisão _R09. Scripts em `supabase/dados/2026-11-16c` e `2026-11-16d`.
- `produtos.codigo_sap` guarda o código PAM (campo "Código PAM / SAP" no Ajuste do produto). Ao importar uma tabela CIF, a tela da tabela vigente mostra "Custo do estoque" (antes → depois) e o Admin grava (`custos_pela_tabela`, `aplicar_custos_tabela`; migração 35). Só a tabela vigente grava; diferença menor que 1 centavo é ignorada.
- Ficam com o custo da BASE: JDTA até DN 600, válvulas R23 GTW, tê JGS 400×400 (eliminado da PAM), TJGSF 100×100/100×80/80×80 e TFF 250×150 (não estão na tabela). Anéis de junta mecânica (com custo do anel JGS/AGSSBR) aguardam o valor certo.

## 16/11/2026 — Entrega padrão, estoque mínimo dos anéis e memória do projeto

- Item novo de orçamento entra com entrega de 15 dias (gatilho `item_padrao_material_toco`, migração 38); o vendedor muda no item.
- Estoque mínimo 100 nos anéis ABF e anéis JGS (gera o aviso de repor). Alma metálica e junta mecânica ficaram em 5.
- `CLAUDE.md` na raiz guarda as regras ensinadas pelo Victor; toda regra nova entra nele.
- 16/11/2026 (correção do Victor): toco/tubo com medida volta a ser por **quantidade (UN)**, com "L=…" na descrição como no pedido; a conversão para metro da migração 37 foi desfeita (migração 39).

## 16/11/2026 — Flanges dos tubos fabricados saem do estoque

- Victor: "vou colocar flange que a gente usa nos tubos; dá para marcar como saída quando pedirem tubos que vão flange?"
- `aprovar_orcamento` (migração 40): tubo fabricado (TFL/TFP/TFJGS, com aba +1) gera a linha "FLANGE … — p/ tubo do item N" no pedido, com reserva; a baixa acontece no Enviado. Flange = produto da categoria FLANGE AVULSO com o DN e a PN (da descrição). Sem flange cadastrada para o DN, o evento do pedido avisa.
- 16/11/2026 (correção do Victor): flange-flange usa 2 flanges e flange-ponta 1; a aba de vedação não conta. Produtos ganharam o campo PN (269 preenchidos pelo código PAM ou pela descrição), visível na lista e na ficha do estoque e editável no Ajuste (migração 41).
- 16/11/2026: código do produto passou a ser o código SAP da PAM (379 produtos; antigo em `codigo_original`). Gatilho `produto_codigo_segue_sap` (migração 42) faz o mesmo quando o SAP é preenchido no Ajuste; a tela vai para o endereço novo.

## 16/11/2026 — Compras (reposição do estoque)

- Victor: "uma aba para fazer pedidos para abastecer o estoque; como não chegou ainda, fica como algo para ver que já pediu; quando chegar, lançar entrada automática no estoque".
- Tabelas `compras` e `compra_itens` (migração 43); visão `compras_a_caminho`; funções `criar_compra`, `receber_compra` (ENTRADA com motivo "Compra nº X — fornecedor" e a NF; parcial vira "Chegou parte") e `cancelar_compra`.
- Telas: Estoque → Compras (a caminho / recebidas), Nova compra (fornecedor, nº do pedido, previsão, itens com marca e custo opcional), compra (receber com NF, cancelar). Ficha do produto mostra o que está a caminho. Teste e2e `compras.cjs`.
- Pendente: PDF do pedido ao fornecedor no template que o Victor vai mandar.

## 17/11/2026 — Pedido de compra PAM no template da MT

- Victor mandou a planilha "PEDIDO DE COMPRA - Nº 032 - 2026 - SG": "pegue todas as fórmulas, limpe os dados; itens acabando no estoque aparecem automático; só colocar a quantidade e gerar tudo (Excel e PDF)".
- Template limpo (sem itens, sem links externos/calcChain/caminho do OneDrive; PROCV com intervalo fixo — o original "andava" linha a linha e as últimas linhas pulavam o começo da tabela; data fixa em vez de HOJE(); Excel recalcula ao abrir) guardado em `apps/web/src/lib/compras/modelo-arquivos.ts`. O gerador (`pedido-pam.ts`) monta a aba do pedido a partir da linha modelo e a aba "TABELA DE PREÇO PAM" com a tabela PAM CIF vigente. Conferido: valores gravados = fórmulas recalculadas (0 diferenças com 5 e 130 itens).
- PDF (`pedido-pdf.tsx`): mesmas colunas A–H, logo e rodapé da MT em toda página, totais e condições gerais.
- Migrações 44 (número do pedido por ano, desconto, configuração `pedido_compra_pam`) e 45 (`sugestao_pedido_pam`). Condições gerais ficam na configuração (não no repositório).
- Estoque mostra o que está pedido: "(+100 pedido)" ao lado do saldo.
- Quem faz o pedido PAM: Admin, Gerente e Vendas (o pedido mostra preço; Estoque não vê custo). Estoque recebe/lança a entrada.

## 17/11/2026 — Pedido 032/2026 registrado; versões SP são as que a MT compra

- Victor pediu para colocar no sistema o pedido 032 (planilha) como a caminho. Os 121 itens eram versões SP ("C…_SP"), que não batiam com o estoque (ligado às versões sem SP desde 16/11). Victor: "sim, compramos SP" e "cadastrar como novos".
- `supabase/dados/2026-11-17b_pedido_032_versoes_sp.sql`: 71 produtos passaram ao código SAP da versão SP (código do produto acompanha; custo pela tabela PAM vigente); 50 produtos novos (contraflange JM, luva de correr JM, tocos e extremidades com aba, tês FF, reduções ponta-bolsa, placa de redução, flanges avulsos DN 350/700); compra PAM nº 032/2026 (121 itens, 2.426 peças, R$ 827.507,14 = total da planilha).

## 17/11/2026 — Flanges avulsas no estoque; flange do tubo fabricado sai na aprovação

- Contagem do Victor (fotos dos paletes + "contagem fundo fábrica"), todas PN 10, PAM com furação (FA.10_SP; DN 100/150 FA.10/16_SP): DN 100 = 300, 150 = 100, 200 = 137, 250 = 67, 300 = 82, 350 = 10, 400 = 59, 500 = 184, 600 = 119. Victor: "tem a mesma flange em vários lugares diferentes" — soma de todos. Script `supabase/dados/2026-11-17c_flanges_avulsas.sql` (8 produtos novos, DN 350 já existia; custo da tabela PAM vigente; saldo INICIAL na marca PAM).
- Victor: "quando orçar um tubo que vai flange e o orçamento for aprovado, lançar a saída dele do estoque com base na sua PN e DN". Migração 46: a aprovação dá a SAÍDA das flanges na hora (reserva fica BAIXADA; o Enviado não baixa de novo). Cancelar o pedido não devolve as flanges (podem já estar soldadas): se voltarem, lançar entrada.
- Corrigido em `produto_flange`: o nome `pn` era lido como a coluna do produto, então flange "10/16" (DN 100/150) não era achada e uma PN 10 servia para tubo PN 16. Testado com o orçamento SM7 (20 tubos) em transação desfeita: 20 flanges saíram, incluindo as DN 150.

## 17/11/2026 — Nº da proposta escolhido pelo vendedor; sem "v2/-R1"

- Victor: "tire esse v2 da proposta e deixe a opção da gente colocar o Nº". Migração 47: campo `orcamentos.numero_proposta` (copiado nas novas versões). No cabeçalho, "Nº da proposta (sai no PDF)"; vazio → número do sistema. O PDF, o nome do arquivo, o título, a lista, a busca e o pedido mostram esse número, sem a revisão. O histórico de versões continua no fim da tela do orçamento.

## 17/11/2026 — Alerta de licitações (PNCP)

- Victor perguntou se o Sellbird (prospecção por e-mail frio) serviria; conclusão: pouco, porque a venda da MT vem de cotações e licitações. Escolheu começar pelo alerta de licitações.
- Fonte: API pública de consulta do PNCP (`/api/consulta/v1/contratacoes/publicacao`), modalidades pregão (6, 7), dispensa (8) e concorrência (4, 5); a busca por palavra do portal (`/api/search`) não responde de servidor. Cerca de 4.500 editais por dia.
- Filtro (`scripts/licitacoes/coletar.py`): objeto com termo forte (ferro fundido junto de tubo/conexão/válvula, hidrômetro, tampão de ferro/PV, válvula gaveta/borboleta, ventosa, junta de desmontagem/Gibault, colar de tomada, adutora) entra direto; objeto amplo (material hidráulico, saneamento, rede de água, SAAE/companhias) abre os itens e entra se algum item bate. Itens de PVC/PEAD/predial e de serviço não contam; dispensa abaixo de R$ 5 mil fica de fora. Teste com 16–17/11: 9 editais de ~5.500 (hidrômetros MS R$ 546 mil, tampões FoFo SP, colar/Gibault SP…).
- Coleta: GitHub Actions `.github/workflows/licitacoes.yml` (06:37 e 12:41 de Cuiabá), mesmo segredo do backup (SUPABASE_DB_URL); grava com `registrar_licitacoes(jsonb)` (só o dono do banco), que avisa Admin/Gerente/Vendas (aviso com link, `notificacoes.url`). Migração 48.
- Tela `/licitacoes` (Mais → Licitações): abas Novas / Tenho interesse / Descartadas / Encerradas, filtro por UF e busca; link para o edital no PNCP.
- 17/11/2026 (correção): Victor viu ar-condicionado na lista. Causas: "K7" do ar-condicionado cassete lido como tubo classe K7; ventosa de suporte de antena; serviços (leitura de hidrômetro, impressora de faturas, ligações) entrando pelo objeto ou pelo texto complementar; motobomba "para adutora". Agora: K7/K9 só com tubo/ferro dúctil; ar-condicionado/split/BTU fora; ventosa só de água/ar/DN; objeto de serviço sempre vai para os itens e só o objeto (não o complementar) decide; itens de leitura/troca/instalação/cavalete/lacre não contam. 12 licitações removidas (supabase/dados/2026-11-17h).
- 17/11/2026: Victor: "buscar apenas por tubos/tocos flangeados de ferro fundido". O filtro passou a aceitar só item que começa com tubo/toco/carretel, tem flange (flangeado, FF, FP/PF, BF/FB, flange-ponta…) e é de ferro (ferro fundido, dúctil, FoFo, FFD, FD); objeto entra direto só se falar de tubo/toco flangeado de ferro. Hidrômetro, tampão, válvula, colar de tomada, conexões e registros saíram.

## 19/11/2026 — Aba Clientes

- Victor: "deixe uma aba para ver os clientes, e a opção de cadastrar um novo com aquela busca que tem no orçamento pelo CNPJ para achar a razão social; logo abaixo de orçamentos". Tela `/clientes` (lista com busca e páginas de 50, ficha com edição e orçamentos do cliente, "Novo orçamento para este cliente"), `/clientes/novo` com o mesmo "Consultar CNPJ na Receita" do orçamento. Menu do computador: logo abaixo de Orçamentos; celular: em Mais (barra de baixo já tem 5 itens). Sem migração: usa a tabela `clientes`, o índice único de CNPJ e as permissões que já existiam. e2e `clientes.cjs`.

## 19/11/2026 — Pedido 032 com os preços finais; desconto da PAM escolhido em cada pedido

- Victor mandou o PDF final do pedido 032/2026 ("ganhamos um desconto maior"): quantidades iguais; preços com 10% sobre a tabela PAM (antes 9%), TOFAV.10_SP 200/300 com 12%. Total R$ 827.507,14 → R$ 818.014,77 (`supabase/dados/2026-11-19b`).
- Victor: "tem que apenas deixar a % para escolher e ver o que vai bater". Pedido de compra PAM ganhou o campo "Desconto PAM (%)" (padrão da configuração, 9%) com total de tabela e com desconto na hora; item posto à mão busca o preço de tabela. No pedido gerado (sem nada recebido), "Aplicar desconto" recalcula os custos (× (1 − novo) ÷ (1 − antigo)) e o Excel/PDF (migração 50: `numerar_pedido_compra(compra, desconto)` e `mudar_desconto_compra`).

## 19/11/2026 — Clientes do sistema antigo; ordem do estoque; junta mecânica = luva de correr JM

- Victor pediu para apagar todos os clientes (confirmou "apagar de vez"; trava `trg_clientes_sem_delete` desligada só naquela transação) e depois mandou `clientes.rar` (CFO do sistema antigo). Entraram 1.329 clientes (código C…), sem os 681 fornecedores (F…) e sem o "CONSUMIDOR". Dados pessoais fora do repositório (`supabase/dados/2026-11-19e` só descreve).
- "Arrume o estoque por ordem alfanumérica": as descrições têm grafias diferentes ("C90 FF - DN 350" × "C90 FF- DN 50", "C 11" × "C11", "DN100" × "DN 100") e ficavam em blocos separados. Migração 51: `chave_alfanumerica` (sem acento/pontuação/espaços repetidos, letra junto do número) na ordem de `buscar_estoque`. Descrições não mudaram.
- "Luva de correr JM é a mesma de junta mecânica; junte": 12 juntas com luva do mesmo DN passaram o saldo por marca (ajuste de saída + entrada, motivo explicando) e ficaram inativas; apelidos da planilha do Leandro foram para as luvas. DN 350, 450 e 800 (sem luva) viraram "LUVA DE CORRER JM DN …" (350/450 com código e custo PAM CLCRJM_SP; 800 sem PAM).

## 23/11/2026 — Corrigir saldo por marca no Ajuste

- Victor: "arrume para o administrador editar os itens do estoque, como nome, quantidade, marca". Nome, categoria, DN, PN, medida, unidade, mínimo, SAP, multiplicador, IPI, ativo e valor já eram editados no Ajuste. Faltava a quantidade direta: "Corrigir saldo por marca" mostra o saldo de cada marca, aceita o saldo certo (e incluir outra marca) e lança a diferença como AJUSTE_ENTRADA/SAIDA com "Correção de saldo: <motivo>" num grupo só (`corrigir_saldo`, migração 52). Estoque continua mudando só por movimento com motivo. e2e `corrigir-saldo.cjs`.

## 23/11/2026 — Plano futuro: calculadora oficial da Reforma Tributária (CBS/IBS)

- A Receita publicou no GitHub (Portaria Cotec nº 342/2026, licença MIT) a Calculadora de Tributos da RTC: `ReceitaFederal/calculadora-rtc-regime-regular` (API REST em Java 25/Spring Boot + SQLite: CBS, IBS e IS por item com memória de cálculo e fundamentação legal, tabelas oficiais de NCM/CST/cClassTrib/alíquotas, geração e validação do grupo IBS/CBS no XML), além de `-simples-nacional` e `-gerador-danfse`.
- Victor: útil, mas ainda não vamos usar — **plano futuro**. Ideias quando chegar a hora: CBS/IBS no orçamento ao lado do preço atual; resultado líquido com crédito de CBS/IBS das compras; conferir CBS/IBS das NFs da PAM; consulta de classificação/alíquota por NCM. Exige rodar a API num serviço à parte (não roda na Vercel) e validação do contador.

## 23/11/2026 — Itens em revisão fora do estoque

- Victor: "esses itens que estão em revisão, oculte do estoque; deixa apenas em pendências do cadastro; quando chegarem a gente coloca lá manualmente". Migração 53: `buscar_estoque` só mostra `em_revisao` com o filtro REVISAO (lista 613 → 598; os 15 ficam em Pendências → Em revisão). `corrigir_saldo` tira da revisão o item cuja revisão era de saldo; no Ajuste (cadastro) há a caixa "Em revisão" para marcar/desmarcar à mão. e2e `corrigir-saldo.cjs` cobre marcar/desmarcar.
- 23/11/2026 (continuação): "tira do estoque os que estão nos 48 sem quantidade; deixe só os que já foram corrigidos (Ultra PEAD 150x180, C22 400)". Migração 54: `reavaliar_revisao` + gatilhos em movimentos e custos — a revisão sai sozinha quando o produto recebe o que falta (quantidade e/ou valor, pelo texto do motivo). C22 FF DN 400 (+2) e Ultra PEAD 150x180 (+20, confirmado pelo Victor) voltaram ao estoque; os 11 sem valor e sem quantidade (anel ABF 550/650, 4 reduções flangeadas, tê JGS 700×700, Ultralink G/I, Ultraquick G/I) foram para a revisão (`supabase/dados/2026-11-23a`). Os 37 sem valor com saldo continuam no estoque. Estoque: 589 itens; Pendências: 48 sem valor, 24 em revisão.

## 23/11/2026 — Recontagem: tubos e tampões
Tubos ponta-bolsa K9 contados por barra (UN), custo = preço/m da PAM × 6; a tela da tabela e o pedido PAM tratam
isso (migração 55). 15 tubos + 3 tampões Koru criados com entrada INICIAL da folha do Victor (736 peças). Flanges da
folha: Victor mandou somar ao saldo (AJUSTE_ENTRADA, 1.044 peças; DN 100 lançado na PAM).

## 23/11/2026 — Itens sem valor: PAM, Angolini, volante, tampões
VBW alavanca DN 50–200 e reduções 350×250/450×400 pela PAM CIF; extremidade FB 50, tês (FF 50×50, JGS 150×75,
200×50, 250×50, 700×700, JGSF 300×80 = BBB 300×80), redução 300×100 e luva JM 800 pela Angolini FOB 01/09/2026 sem
IPI; volante 65/85 = PAM VOL_R23GTW_R08 80; tampões Koru 600 = R$ 390 (Victor).

## 23/11/2026 — Tubos ponta-bolsa passam para metro
Esgoto DN 80 corrigido para 114 barras; esgoto DN 100 criado com 45 barras; depois todos os 16 tubos K9 viraram
unidade M (saldo × 6 por AJUSTE_ENTRADA "Conversão barra → metro", custo por metro da PAM CIF).

## 23/11/2026 — Estoque: marcas e categorias com várias seleções
Os dois seletores viraram caixas de seleção com marcação múltipla (pedido do Victor). Migração 56 acrescenta listas
em `buscar_estoque`; os parâmetros antigos (um id) continuam para relatórios e busca.

## 23/11/2026 — Itens sem quantidade ocultos no estoque
"Sem unidades" = nunca teve lançamento (saldo 0): 219 itens saem da lista do estoque e vão para Pendências → Sem
quantidade. Os que zeraram depois de ter estoque continuam visíveis (Zerado) para não perder o aviso de repor.

## 25/11/2026 — ICMS por item; frete e despesas por orçamento
ICMS deixou de ser 3% fixo: com IPI 13% − 75% (3,25%), sem IPI 17% − 83% (2,89%). Frete e despesas da empresa podem ser
mudados ou zerados em cada orçamento (`orcamentos.frete_pct`, `despesas_pct`; vazio = padrão). Orçamentos já feitos
só mudam de preço quando alguém altera algo no cabeçalho (o banco recalcula). Migração 60.

## 25/11/2026 — ICMS pela lei (UF de entrega, contribuinte, DIFAL)
Revisão com o Victor: ICMS passa a depender da UF de entrega (MT: interna com benefício por item; fora: 12% − 75%);
contribuinte não tira mais o ICMS do preço (a MT recolhe); DIFAL volta ao preço para não contribuinte fora de MT.
Percentuais provisórios até o contador confirmar alíquota interna, benefício e regime especial. Migração 61.
Orçamentos existentes só recalculam quando o cabeçalho é salvo.

## 25/11/2026 — Preço pela lei (indústria, lucro presumido)
Victor confirmou: MT é indústria, lucro presumido, aproveita crédito de IPI/ICMS das compras; ICMS com IPI em MT é
12% − 75%. Nova conta: IPI por fora com crédito do IPI da compra; ICMS sobre P ou P+IPI (contribuinte ou consumidor
final); PIS/COFINS sobre P − ICMS. Resultado: preços ~3,7% menores que a conta antiga (curva R$ 644 → R$ 620) com o
mesmo lucro de 10% da nota. Crédito de ICMS das compras fica de fora até o contador confirmar o estorno pela redução.


## 25/11/2026 — Editar o total do orçamento
Victor pediu para editar o total direto no topo e deixou a forma de distribuir a critério do sistema. Escolha: mesma
proporção em todos os itens (mexendo só no multiplicador), porque mantém a relação de preços entre as peças e não
estoura o limite de 5% do desconto por item. Bloqueia abaixo do custo; o lucro resultante aparece no quadro
"Resultado líquido". Testado no orçamento 459 (R$ 26.296 → R$ 24.000 exato, com rollback).

## 25/11/2026 — Desconto sai de frete, despesas e lucro
Victor: ao baixar o preço (editar total ou valor do item), tirar da margem de frete, despesas e lucro, que a empresa
tem liberdade de mexer. Impostos (PIS, COFINS, ICMS, IPI), comissão e DIFAL continuam pela lei/percentual. A sobra
é repartida proporcionalmente entre frete, despesas e lucro; acima do preço cheio, o excedente vai todo para o lucro.
"Mín. sem prejuízo" virou "Mín. (zera frete, despesas e lucro)".

## 30/11/2026 — Início por setor e barra grafite
Victor aprovou a prévia do Início (superfícies sólidas, sem vidro/desfoque). Admin e Gerente veem a visão "gerente";
Vendas, Estoque e Financeiro a sua; Logística vê pedidos para enviar/atrasados e Só leitura vê a visão de consulta
sem custos. Faixa de 4 números, "O que precisa de você hoje" (`minhas_pendencias()` + resumos de cadastro para o
gerente), gráfico do mês e atalhos. Tudo lido com o login da pessoa (RLS); cartão que o papel não enxerga some.
O menu do computador saiu da lateral e foi para a barra grafite em pílulas; o celular mantém a barra de baixo.
O painel antigo ("Resumo do mês") continua abaixo.

## 30/11/2026 — Sai o "Resumo do mês"; visual do Início em todas as abas
Victor pediu para remover o painel antigo de baixo do Início e pôr a setinha de mês no topo (muda os números do mês
e o gráfico). Orçamentos, Estoque, Clientes, Pedidos, Relatórios e Mais ganharam o mesmo visual (título grande com
subtítulo, painéis com cabeçalho, pílulas de filtro, cantos de 10 px, azul epóxi).

## 30/11/2026 — Revisão do sistema ("pode fazer tudo que você consegue")
- Avisos no celular: `pegar_pushes_pendentes` só entrega os avisos gerados pela ação de quem chama (antes qualquer
  logado lia os de todos pela API). Migração 73.
- Histórico do banco: as 4 migrações aplicadas hoje viraram arquivo; 59–71 registradas em supabase_migrations.
- Telas alinhadas às permissões por setor (Vendas não cria compra/pedido PAM, não edita cadastro/custo, não lança
  pagamento — o banco já recusava; editar cadastro "salvava" sem gravar).
- CI no GitHub (tipos, lint, testes). "Baixar PDF" passa o rascunho para Enviado. Ficha do cliente com histórico.
- Fica com o Victor: ligar a proteção de senha vazada no Supabase (Auth); conferir se mínimo 20 serve para tudo;
  completar contribuinte (564 clientes) e SAP (162 produtos).

## 30/11/2026 — Contribuinte de ICMS automático
Victor pediu que, ao escolher o cliente, o sistema já saiba se é contribuinte e se a entrega é fora de MT, para os
impostos entrarem sozinhos. Decidiu: empresa sem IE = NÃO contribuinte (fora de MT entra DIFAL). Gatilho no cadastro
+ acerto dos 564 sem informação. Orçamentos já feitos não mudam.

## 30/11/2026 — Planilha TABELA_ANGOLINI.xls é a tabela antiga
A planilha enviada (fev/2025) é a tabela Angolini anterior: a de 09/2026 do sistema = planilha × 1,10. Os custos
Angolini 2026 ficaram como estão; 4 itens sem SAP que ainda tinham o custo antigo do AppSheet foram para a 2026
(`supabase/dados/2026-11-30f`). Não importar essa planilha como tabela nova.

## 01/12/2026 — E-mail semanal de apresentação
Victor: apresentação da MT, 1 vez por semana, para todos os clientes com e-mail, dividindo os clientes entre os 4
vendedores (contato e WhatsApp de cada um). 934 e-mails de 872 clientes (repetidos e campos com vários e-mails
tratados). Preparado e desligado; só liga depois do teste com os vendedores e do ok do Victor.

## 14/12/2026 — Esteira do pedido por setor e alertas
Etapas Vendido → Separação → Fabricação (se houver) → Paletização → Enviado → Entregue; cada setor avança a sua e o
próximo é avisado no celular. Financeiro confere sem travar. Alertas diários de atraso por etapa (prazos editáveis) e de
entrega chegando. Novo papel Fábrica. Migrações 98–100.

## 14/12/2026 — Importar orçamento feito fora do sistema
PDF ou Excel lido pela IA e conferido pelo vendedor; itens com o preço do documento (preco_fixo) em vez da conta
custo × margem, para o orçamento ficar igual ao enviado ao cliente. Custo fica para depois. Migração 101.

## 14/12/2026 — Nota fiscal anexada ao pedido (sem emitir pelo sistema)
Victor escolheu, por enquanto, só anexar o XML/DANFE emitidos fora; o sistema lê o XML e preenche o pedido. Emissão
direta na Sefaz fica para quando sair da fase de testes. Migração 102.
