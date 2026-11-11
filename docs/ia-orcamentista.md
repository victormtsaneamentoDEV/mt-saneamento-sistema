# Agente de IA — "Montar com IA" (etapa 1: orçamentista)

**Onde:** orçamento → Adicionar item → aba **Montar com IA ✨** (só Vendas, Gerente e Admin).

**Como funciona**
1. O vendedor cola o pedido do cliente (texto de WhatsApp/e-mail/lista) e/ou anexa PDF ou foto (até 6 MB).
2. O agente (Claude — padrão **Haiku 5.5 com esforço máximo**; o admin troca em **Mais → Inteligência artificial**: Haiku 5.5, Sonnet 5.5 ou Opus 5.5 e o esforço de baixo a máximo) usa três ferramentas do próprio sistema:
   - `buscar_itens` — a MESMA busca do orçamento (tabelas PAM/Angolini vigentes, sem XP/SP, + estoque com custo);
   - `calcular_tubo_fabricado` — a MESMA calculadora de tubo fabricado (fator 1,05, PAM vigente);
   - `propor_itens` — entrega o rascunho (item, quantidade, água/esgoto, confiança, observação).
3. O servidor confere o rascunho: item de catálogo só vale se a chave veio de uma busca real; tubo só se o cálculo aceitou.
   Itens inventados ou fora do catálogo aparecem como "Não encontrado" e não podem ser marcados.
4. O vendedor marca, ajusta quantidades e clica em **Adicionar** — os itens entram pelos caminhos normais
   (mesma regra de preço: × 1,5, fabricado × 1,4, anéis/parafusos × 2; desconto até 5% depois, no item).

**A IA não grava nada sozinha** e não vê nada além do que o vendedor logado vê.

**Configuração (Vercel):** variável de ambiente `ANTHROPIC_API_KEY` (Settings → Environment Variables, Production)
e um novo deploy. Sem ela, a aba avisa "A IA ainda não está configurada".

**Custos:** cobrados por uso na conta da Anthropic (console.anthropic.com → Usage). Cada leitura registra no log do
servidor (Vercel → Logs, "IA orçamento") os tokens usados. Fallback de recusa (`fallbacks: "default"`) só no Sonnet/Opus — o Haiku 5.5 não tem. Configuração em `configuracoes` (`ia_modelo`, `ia_esforco`; sem linha = Haiku 5.5 / max).

**Arquivos:** `apps/web/src/lib/ia/orcamentista.ts` (agente e instruções), `apps/web/src/app/(app)/orcamentos/acoes-ia.ts`
(ação + conferência), `apps/web/src/app/(app)/orcamentos/[id]/montar-ia.tsx` (tela).
**Teste:** `e2e/ia-orcamento.cjs` com o simulador `e2e/mock-anthropic.cjs` (sem gastar nem precisar de chave).

**Próximas etapas:** perguntas rápidas sobre estoque/preço/pedidos; pedido do WhatsApp chegando direto como rascunho.
