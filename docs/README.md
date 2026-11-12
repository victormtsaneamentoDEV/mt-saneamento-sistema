# Documentação do sistema

| Para quem | Documento | O que tem |
|---|---|---|
| Todos | Mais → Guia rápido (no app) | passo a passo por função |
| Administrador | [guia-administrador.md](guia-administrador.md) | liberar usuários, notificações, backup, tabelas de preço |
| Administrador | [seguranca.md](seguranca.md) | como o sistema se protege, checklist do admin, o que fazer num incidente |
| Administrador | [lgpd.md](lgpd.md) | dados pessoais: registro das operações, operadores, pedidos dos titulares, prazos de guarda |
| Público | página `/privacidade` do sistema | aviso de privacidade (espelha o lgpd.md) |
| Técnico | [../README.md](../README.md) | estrutura, como rodar, testes, banco |
| Técnico | [decisoes.md](decisoes.md) | decisões de projeto e o porquê |
| Técnico | fases [0](fase-0-planejamento.md), [2](fase-2-estoque.md), [3 orçamentos](fase-3-orcamentos.md), [3 tabelas](fase-3-tabelas-preco.md), [4](fase-4-pedidos.md), [5](fase-5-painel-relatorios.md), [6](fase-6-acabamento.md) | o que cada parte faz e como foi testada |
| Agentes de IA / vendas | [manual-orcamentos-ia.md](manual-orcamentos-ia.md) | como montar, conferir e lançar orçamentos: fontes de custo, regra de preço, tubo fabricado, desconto, checklist |
| Técnico | [ia-orcamentista.md](ia-orcamentista.md) | a IA do orçamento |
| Técnico | [ux-ui.md](ux-ui.md) | padrões de tela |
| Técnico | [migracao/relatorio-estoque.md](migracao/relatorio-estoque.md) | migração do estoque do AppSheet |

**Quando mudar algo no sistema:** se o recurso novo usar dados de pessoas (um campo novo de cliente, um serviço externo novo), atualize a seção 2 ou 3 do `lgpd.md` e a página `/privacidade` (`apps/web/src/app/privacidade/page.tsx`).
