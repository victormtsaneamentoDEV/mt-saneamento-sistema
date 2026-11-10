# Fase 6 — Acabamento

## App no celular e sem internet
- **Instalável (PWA).** No Android: Chrome → Instalar app. No iPhone: Safari → Compartilhar → Adicionar à Tela de Início. O ícone tem atalhos para Lançar, Lançar sem internet e Pedidos.
- **Service worker (`public/sw.js`).** Não guarda páginas com dados (preços, clientes). Guarda só os arquivos do app e a página `/offline`. Sem internet, qualquer página redireciona para `/offline`.
- **Lançar sem internet (`/offline`).** Só entrada e saída. A tela usa a lista de produtos guardada no aparelho (IndexedDB). Essa lista é baixada sozinha, a cada 6 horas, para quem lança estoque.
  - Os lançamentos ficam numa fila no aparelho e são enviados sozinhos quando a internet volta (ou em "Enviar agora").
  - Cada lançamento tem uma chave única. Reenviar o mesmo lançamento não duplica nada (`lancar_offline` no banco).
  - O lançamento grava a hora em que foi feito no aparelho, limitada aos últimos 7 dias e nunca no futuro, com a observação "Lançado sem internet".
  - Se um lançamento for recusado (por exemplo, UN fracionado), ele fica marcado em vermelho na fila para corrigir ou apagar.

## Busca global
- **Onde fica:** na lupa (no topo do Início, no celular), em "Buscar" (computador) ou na tecla `/`.
- **O que procura:** produtos (código ou descrição), orçamentos e pedidos (por número ou cliente) e clientes (nome, cidade ou CNPJ).
- **Permissões:** cada papel só vê o que já podia ver (orçamentos, só para quem vê custo).

## Código de barras
Retirado em 10/11/2026, a pedido do Victor. As etiquetas, o leitor pela câmera e o gerador Code 128 saíram do sistema.

## Notificações no celular (push)
- **Como ativar:** Mais → Notificações no celular → Ativar neste aparelho. No iPhone, só funciona com o app instalado na Tela de Início.
- **O que chega:** os mesmos avisos dos pedidos (pedido novo, etapas, envio, cancelamento, confirmado para o financeiro). Tocar na notificação abre o pedido.
- **Requisito:** as chaves `NEXT_PUBLIC_VAPID_PUBLIC_KEY` e `VAPID_PRIVATE_KEY` na Vercel (veja o guia do administrador). Sem elas, o resto funciona normalmente.

## Backup
- **Cópia completa em Excel (Mais → Backup, só Admin).** Tem uma aba por tabela. O teste conferiu que as contagens batem com o banco.
- **Backup diário automático (`.github/workflows/backup-diario.yml`).** Faz um `pg_dump` do banco todo dia às 03:17 (Cuiabá) e guarda por 30 dias nos artefatos do GitHub Actions. Precisa do segredo `SUPABASE_DB_URL`.

## Guia rápido
- Fica em Mais → Guia rápido, com passos por papel (a parte da própria pessoa aparece primeiro).
- O texto está em `apps/web/src/lib/guia.ts`.

## Testes
| Onde | Arquivo | Verificações |
|---|---|---|
| Banco | `supabase/tests/07_offline.sql` e `08_push.sql` | 198 no total |
| Unidade | `apps/web` (relatórios) | 34 |
| Navegador | `apps/web/e2e/fase6.cjs` | 12, estável em 4 de 4 execuções |
