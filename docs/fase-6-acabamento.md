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
- **Etiquetas (Estoque → Etiquetas).**
  - Folha A4 com 24 etiquetas de 70 × 37 mm, para folha adesiva ou papel comum.
  - Podem ser feitas por categoria ou para produtos escolhidos.
  - Dá para escolher cópias por produto, pular as etiquetas já usadas na folha e mostrar a marca.
  - Na ficha do produto há o atalho "Imprimir etiqueta".
- **Formato:** Code 128 com o **código** do produto. O teste lê de volta as barras impressas com um leitor independente (zxing).
- **Leitura:** botão de câmera no Estoque, no Lançar, na busca de produtos e no Lançar sem internet.
  - Usa o leitor nativo do aparelho (Android) ou o zxing (iPhone).
  - Leitor USB ou Bluetooth funciona direto no campo de busca.
  - O código lido abre a ficha ou o lançamento do produto (`/estoque/abrir`).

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
| Unidade | `packages/regras` (Code 128) | 86 |
| Unidade | `apps/web` (relatórios, etiquetas lidas de volta) | 35 |
| Navegador | `apps/web/e2e/fase6.cjs` | 12, estável em 4 de 4 execuções |
