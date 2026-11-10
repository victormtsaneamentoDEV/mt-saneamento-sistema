# Guia do administrador

## 1. Liberar usuários
1. A pessoa se cadastra no site.
2. Em **Mais → Usuários**, libere o cadastro e escolha o papel: Vendas, Estoque, Financeiro, Logística, Gerente ou Leitura.
3. No caso dos vendedores, ajuste o **número inicial** das propostas.

## 2. Ligar as notificações no celular (uma vez)
1. Na Vercel, abra o projeto e vá em **Settings → Environment Variables**.
2. Crie as duas variáveis abaixo, marcando Production, Preview e Development. Os valores foram gerados na sessão de implantação e estão no arquivo `chaves-notificacoes.txt` entregue ao administrador.
   - `NEXT_PUBLIC_VAPID_PUBLIC_KEY`
   - `VAPID_PRIVATE_KEY` (secreta: não compartilhe)
3. Em **Deployments**, abra o último deploy e use **⋯ → Redeploy**.
4. No celular, vá em Mais → Notificações no celular → Ativar → Enviar teste.

Se as chaves forem trocadas um dia, cada pessoa precisa ativar de novo nos aparelhos.

## 3. Ligar o backup diário (uma vez)
1. No Supabase, abra o projeto e clique em **Connect**. Em **Session pooler**, copie a **URI**. Ela começa com `postgresql://postgres.azkduneeqffzofbqwiki:...`.
2. Troque `[YOUR-PASSWORD]` pela senha do banco. Se não souber a senha, crie uma nova em **Project Settings → Database → Reset database password**.
3. No GitHub, abra o repositório e vá em **Settings → Secrets and variables → Actions → New repository secret**. Use o nome `SUPABASE_DB_URL` e cole a URI.
4. Vá em **Actions → Backup diário → Run workflow** para testar. Ao terminar, o arquivo aparece em "Artifacts".

**Para restaurar** (com ajuda técnica), use `pg_restore --clean --no-owner -d "<URI do banco>" mt-saneamento-AAAA-MM-DD.dump`.

## 4. Cópia em Excel
Em **Mais → Backup → Baixar cópia completa**. Vale guardar no Drive de vez em quando.

## 5. Tabelas de preço
Em **Mais → Tabelas de preço**, envie a planilha nova da PAM ou da Angolini, confira as diferenças e aplique.
