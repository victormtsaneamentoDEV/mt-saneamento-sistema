# LGPD: proteção de dados pessoais

Documento interno da MT Saneamento (V E Gomes Araújo Ltda.) sobre os dados pessoais deste sistema. Escrito em 11/11/2026 a partir do que o sistema realmente guarda. Revise sempre que entrar um recurso novo que use dados de pessoas.

> Este documento organiza o que a LGPD (Lei 13.709/2018) pede e serve de base para a empresa. Não substitui a revisão de um advogado ou do contador, principalmente nos prazos de guarda fiscal.

## 1. Precisa mesmo?

Sim. A LGPD vale para qualquer empresa que guarda dados de pessoas físicas, mesmo em vendas entre empresas. O sistema guarda:
- **nome, e-mail e celular dos funcionários**, mais o histórico do que cada um fez;
- **nome, telefone e e-mail dos contatos** dos clientes (compradores, engenheiros);
- **CPF** quando o cliente for pessoa física (hoje: 0 de 284 clientes, mas o campo aceita).

A boa notícia: por ser **agente de pequeno porte** (Resolução CD/ANPD nº 2/2022), a MT tem obrigações simplificadas:
- **não precisa nomear um encarregado (DPO)**, mas precisa ter um canal para as pessoas pedirem coisas sobre os dados. O canal é o e-mail contato@mtsaneamento.com.br, informado no aviso;
- pode manter o registro das operações em formato simples (a seção 2 abaixo);
- tem prazo em dobro em algumas comunicações à ANPD.

O que a lei pede e onde está:

| Exigência | Onde está |
|---|---|
| Informar as pessoas (art. 9º) | Página **/privacidade** do sistema, com link nas telas de entrar e de cadastro |
| Registro das operações (art. 37) | Seção 2 deste documento |
| Segurança (art. 46) | [seguranca.md](seguranca.md) |
| Atender os titulares (art. 18) | Seção 4 |
| Comunicar incidentes (art. 48) | Seção 5 e [seguranca.md](seguranca.md#4-se-algo-der-errado-incidente) |
| Contrato com quem trata dados por nós (art. 39) | Seção 3 |

## 2. Registro das operações de tratamento

| Operação | Dados pessoais | De quem | Para quê | Base legal (art. 7º) | Quem acessa | Onde fica | Guarda |
|---|---|---|---|---|---|---|---|
| Acesso ao sistema | nome, e-mail, celular, papel, senha (cifrada pelo Supabase) | funcionários | dar acesso e controlar permissões | execução do contrato de trabalho (V) | o próprio funcionário; Admin e Gerente | `perfis`, `auth.users` | enquanto trabalhar; depois, desativado (ver seção 6) |
| Dados na proposta | nome, celular e e-mail do vendedor | vendedores | aparecer no PDF da proposta | execução do contrato de trabalho (V) | quem vê o orçamento; o cliente que recebe o PDF | `perfis` (campos `proposta_*`) | igual ao acima |
| Cadastro de clientes | razão social, CNPJ/CPF, IE/RG, endereço, contato, telefone, celular, e-mail | clientes e contatos | propostas, vendas, entrega e documentos fiscais | procedimentos preliminares e execução de contrato (V); obrigação legal (II) | funcionários ativos (o estoque precisa para separar e entregar) | `clientes`, `orcamentos`, `pedidos` | 5 anos após a última venda |
| Orçamentos e pedidos | os dados do cliente copiados no documento, condições comerciais | clientes e contatos | fazer a proposta, acompanhar o pedido | execução de contrato (V); obrigação legal fiscal (II) | Admin, Gerente, Vendas (custo) e as áreas do pedido | `orcamentos`, `pedidos` e tabelas ligadas | 5 anos |
| Histórico de alterações | quem fez, quando e os valores antes e depois (podem incluir dados de clientes) | funcionários e clientes | segurança, conferência de estoque, prova em caso de erro ou fraude | legítimo interesse (IX) | Admin e Gerente | `auditoria` | 5 anos |
| Avisos e notificações | texto do aviso, endereço técnico do aparelho | funcionários | avisar sobre pedidos | legítimo interesse (IX); a notificação no celular só se a pessoa ativar | o próprio funcionário | `notificacoes`, `push_inscricoes` | avisos: 1 ano; aparelho: até desativar |
| Montar orçamento com IA | texto ou arquivo do pedido do cliente (pode ter nome e telefone do contato) | contatos de clientes | sugerir os itens do orçamento | procedimentos preliminares de contrato (V) | o vendedor; a Anthropic processa e devolve | não é guardado no sistema; passa pela Anthropic (EUA) | não guardado |
| Backups | cópia de tudo acima | todos | recuperar o sistema se algo der errado | legítimo interesse (IX) | Admin (GitHub privado) | GitHub Actions | 30 dias |

**Dados sensíveis** (saúde, religião, biometria etc.): o sistema **não** guarda. Não coloque esse tipo de informação em observações.

## 3. Quem trata dados para a MT (operadores)

| Empresa | O que faz | Onde | Contrato de dados |
|---|---|---|---|
| Supabase | banco de dados e login | São Paulo (Brasil) | DPA nos termos de uso (supabase.com/legal/dpa) |
| Vercel | hospeda o site | São Paulo (Brasil); a rede de entrega é mundial | DPA nos termos (vercel.com/legal/dpa) |
| GitHub (Microsoft) | código e backups | EUA | DPA nos termos (GitHub Data Protection Agreement) |
| Anthropic | IA do orçamento | EUA | Termos comerciais, que proíbem treinar a IA com os dados da API; DPA disponível |
| Google / Apple | entrega das notificações no celular | EUA | termos dos serviços de push |

**Transferência para fora do Brasil (art. 33):** GitHub, Anthropic e o push enviam dados aos EUA. A base usada é a cláusula contratual padrão dos DPAs dessas empresas, e isso está informado no aviso de privacidade. Para diminuir o envio, a orientação aos vendedores é **colar só a lista de itens** na IA, sem dados pessoais do contato.

**A fazer pelo Admin (uma vez):** aceitar ou baixar os DPAs nos painéis de Supabase, Vercel e Anthropic (normalmente já estão incluídos nos termos aceitos ao criar a conta) e guardar o PDF numa pasta "LGPD" do Drive.

## 4. Pedidos das pessoas (direitos do titular)

Qualquer pessoa (cliente, contato ou funcionário) pode pedir pelo e-mail contato@mtsaneamento.com.br:

| Pedido | Como atender no sistema |
|---|---|
| Confirmar se temos dados dela / ver uma cópia | Buscar o nome, e-mail ou CNPJ na busca global. Mandar os dados do cadastro e a lista de orçamentos e pedidos. Pode usar a cópia em Excel (Mais → Backup), recortando só as linhas dessa pessoa. |
| Corrigir ou atualizar | Editar o cliente (Admin, Gerente ou Vendas). A alteração fica registrada na auditoria. |
| Saber com quem compartilhamos | Responder com a tabela da seção 3. |
| Excluir | Apagar o contato do cadastro do cliente quando não houver venda. **Se houver venda ou nota fiscal, os dados do documento são guardados pelo prazo legal** (art. 16, I). Responda explicando isso. |
| Parar de receber contato comercial | Anotar nas observações do cliente "não contatar" e avisar os vendedores. |

**Prazo:** responder em até **15 dias**. Antes de entregar dados, confirme que é a própria pessoa (por exemplo, responda para o e-mail já cadastrado).

Anote cada pedido:

| Data | Quem pediu | O que pediu | O que foi feito | Respondido em |
|---|---|---|---|---|
| | | | | |

## 5. Incidentes

O passo a passo técnico está em [seguranca.md](seguranca.md#4-se-algo-der-errado-incidente). Do lado da LGPD (Resolução CD/ANPD nº 15/2024):
- **Quando avisar:** se houver dados pessoais expostos e risco ou dano relevante às pessoas (por exemplo, CPF, muitos registros ou dados usados para golpe).
- **Prazo:** **3 dias úteis** a partir de quando a empresa soube. O agente de pequeno porte tem prazo em dobro, mas o ideal é não esperar.
- **Para quem:** a ANPD (formulário em gov.br/anpd) e as pessoas afetadas, em linguagem simples, dizendo o que aconteceu e o que fazer (por exemplo: "desconfie de boleto em nome da MT").
- **Registro:** todo incidente, mesmo sem aviso, fica anotado aqui e é guardado por 5 anos.

| Data | O que houve | Dados e pessoas afetadas | Risco | O que foi feito | Avisou ANPD / pessoas? |
|---|---|---|---|---|---|
| | | | | | |

## 6. Guarda e descarte

| Dado | Prazo | Por quê |
|---|---|---|
| Orçamentos, pedidos e clientes com venda | 5 anos após a venda | prazo fiscal (CTN, art. 173). Confirme com o contador. |
| Clientes só com orçamento, sem venda | 5 anos após o último orçamento | defesa de direitos e histórico comercial |
| Auditoria | 5 anos | mesma lógica dos documentos que ela registra |
| Funcionário que saiu | acesso desligado no dia da saída; o nome permanece no histórico | prova de quem fez o quê |
| Avisos (notificações) | 1 ano | só servem para o dia a dia |
| Inscrição de notificação no celular | até a pessoa desativar ou o aparelho deixar de existir (o sistema apaga sozinho quando o serviço de push recusa) | |
| Backups | 30 dias (apagados automaticamente) | |
| Texto enviado à IA | não é guardado pelo sistema | |

Hoje o descarte depois do prazo é manual e só começa a valer em 2031, porque o sistema começou em 2026. Antes disso dá para criar uma rotina automática.

## 7. Boas práticas para a equipe

- Não compartilhe sua senha. Cada pessoa tem o próprio login, e é ele que aparece no histórico.
- Não mande print com dados de clientes em grupos que não sejam da empresa.
- PDF de proposta vai só para o cliente daquela proposta.
- Na IA, cole só a lista de itens e deixe de fora nome, telefone e CPF do contato.
- Perdeu o celular? Avise o Admin na hora para desativar o acesso.
- Não escreva informação pessoal desnecessária em "observações" (saúde, problemas pessoais, CPF de terceiros).
