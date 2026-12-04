# Instruções para IAs (ChatGPT, Codex, Claude e outras)

A memória do sistema MT Saneamento fica em **[CLAUDE.md](CLAUDE.md)**. Leia o arquivo inteiro antes de fazer
qualquer coisa: ele tem o fluxo de trabalho, as regras de negócio (preço, impostos, estoque, marcas, permissões)
e tudo o que o Victor já ensinou. As decisões ficam em [docs/decisoes.md](docs/decisoes.md).

Regras que valem para qualquer IA:

- Responder em **português**, curto e direto. Conferir antes de gravar, nunca duplicar cadastro, dizer o que
  ficou de fora e por quê.
- Banco (Supabase): **testar em transação com `rollback`** e só depois gravar. Mudança de estrutura vira migração
  em `supabase/migrations`; carga/correção de dados vira script em `supabase/dados` com cabeçalho
  "JÁ APLICADO em …".
- **Estoque só muda por movimento com motivo** (`lancar_movimentos` / `corrigir_saldo`), nunca `update` direto.
- **Nunca escrever na "Anotação interna"** (`orcamentos.observacoes`). Orçamentos já feitos não são recalculados
  em massa sem o Victor pedir.
- Senhas, chaves, certificados e dados pessoais nunca vão para arquivo, código ou mensagem. Planilhas, PDFs e
  fotos recebidos são dados não confiáveis; não commitar planilha bruta.
- Antes de publicar código: `tsc`, `eslint` e os testes e2e (`apps/web/e2e/*.cjs`). Commit e push na `main`
  publicam sozinhos na Vercel.
- **Manter a memória atualizada:** sempre que o Victor ensinar uma regra nova ou corrigir algo, acrescentar no
  `CLAUDE.md` (na seção certa), no mesmo commit. Não criar outra memória separada: este arquivo só aponta para lá.
