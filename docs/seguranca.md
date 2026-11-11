# Segurança

Revisão feita em 11/11/2026. Mostra o que protege o sistema hoje, o que foi corrigido, o que só o administrador pode ligar e o que fazer se algo der errado.

## 1. Como o sistema se protege

| Camada | O que existe |
|---|---|
| **Login** | E-mail e senha (Supabase Auth). Senha com no mínimo 8 caracteres no cadastro. Quem se cadastra fica em "aguardando" e não vê nada até o Admin liberar e escolher o papel. |
| **Permissões** | Proteção por linha (RLS) ligada nas **23 tabelas** do banco. A regra fica no banco, não só na tela: mesmo chamando a API direto, um papel não vê o que não pode. Exemplos: custo só para quem vende; vendedor só altera os próprios orçamentos; auditoria só para Admin e Gerente; importar tabela de preço só o Admin. |
| **Funções do banco** | As funções que fazem operações sensíveis (`aprovar_orcamento`, `mudar_etapa_pedido` etc.) conferem o papel de quem chama antes de agir. Visitantes sem login (`anon`) só executam 4 funções auxiliares sem dados (formatar texto, data de Cuiabá, nome da etapa, sinal do movimento). |
| **Rastreabilidade** | Toda inclusão, alteração e exclusão nas tabelas importantes vai para `auditoria` (quem, quando, antes e depois). Estoque só muda por movimento com motivo; ninguém edita saldo na mão. |
| **Dados no Brasil** | Banco no Supabase em São Paulo (`sa-east-1`) e servidor da Vercel em São Paulo (`gru1`). |
| **Conexão** | Só HTTPS. Cabeçalhos de segurança em todas as páginas (abaixo). |
| **Segredos** | Nenhuma chave no código. Chaves ficam nas variáveis da Vercel (`ANTHROPIC_API_KEY`, `VAPID_PRIVATE_KEY`) e nos segredos do GitHub (`SUPABASE_DB_URL`). O app não usa a chave `service_role` do Supabase: tudo roda com a permissão do próprio usuário. |
| **Celular sem internet** | O app guarda só a lista de produtos e a fila de lançamentos. Preços e clientes não ficam salvos no aparelho. |
| **Backup** | Cópia diária do banco inteiro (GitHub Actions, 30 dias, repositório **privado**) e cópia em Excel sob demanda (só Admin). |
| **IA** | Só Admin, Gerente e Vendas usam. A IA só sugere itens; nada entra no orçamento sem o vendedor marcar. Ela não tem acesso ao banco, só às buscas de itens. |

### Cabeçalhos de segurança (`apps/web/next.config.ts`)
- `Strict-Transport-Security`: o navegador só usa HTTPS.
- `X-Frame-Options: DENY` e `frame-ancestors 'none'`: ninguém consegue abrir o sistema dentro de outro site (golpe de clique falso).
- `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Cross-Origin-Opener-Policy`.
- `Permissions-Policy`: câmera, microfone e localização desligados (o sistema não usa).

## 2. Achados da revisão

| # | Achado | Gravidade | Situação |
|---|---|---|---|
| 1 | Faltavam os cabeçalhos de segurança | Média | **Corrigido** nesta revisão |
| 2 | Não havia aviso de privacidade (LGPD) | Média | **Corrigido**: página `/privacidade`, com link nas telas de entrar e de cadastro |
| 3 | Senha mínima de 6 no Supabase (a tela já pede 8, mas a API aceita 6) | Baixa | **Para o Admin** (item 3.1) |
| 4 | Verificação de senhas vazadas desligada | Baixa | **Para o Admin** (item 3.2) |
| 5 | O Supabase avisa que 20 funções `SECURITY DEFINER` podem ser chamadas por usuários logados | Informativo | **Esperado.** Todas conferem o papel antes de agir. Isso é testado em `supabase/tests` (221 verificações). |
| 6 | `pegar_pushes_pendentes` devolve os endereços de notificação de todos para quem estiver logado (é assim que o envio funciona sem a chave `service_role`) | Baixa | **Risco aceito.** Só funcionários aprovados conseguem chamar. O pior caso é alguém de dentro mandar notificação falsa para um colega. Para eliminar: mover o envio para uma rotina com `service_role`. |
| 7 | Qualquer pessoa pode criar cadastro | Baixa | **Risco aceito.** O cadastro novo não vê nada até o Admin liberar. Se aparecer cadastro estranho, basta não liberar. |

## 3. Checklist do administrador (só você pode fazer)

Faça uma vez; leva uns 10 minutos.

1. **Senha mínima 8 no Supabase.** Supabase → Authentication → Sign In / Providers → Email → *Minimum password length* = 8. As senhas atuais continuam valendo.
2. **Bloquear senhas vazadas.** No mesmo lugar, ligue *Leaked password protection*. É recurso do plano pago do Supabase; se o plano for o gratuito, pode pular.
3. **Verificação em duas etapas nas contas que mandam no sistema.** Ligue no **GitHub**, na **Vercel**, no **Supabase**, no **Google** do e-mail de admin e no **console da Anthropic**. Quem entra nessas contas tem o sistema inteiro.
4. **Limite de gasto na Anthropic.** console.anthropic.com → Limits: coloque um teto mensal. Se a chave vazar, o prejuízo fica limitado.
5. **Backup diário ligado.** Confira em GitHub → Actions → "Backup diário" se as últimas execuções estão verdes. Se não estiverem, veja o [guia do administrador](guia-administrador.md#3-ligar-o-backup-diário-uma-vez).
6. **Repositório privado.** Já está; nunca torne público, porque os backups ficam nele.

### Rotina
- **Quando alguém sair da empresa:** no mesmo dia, Mais → Usuários → desativar. Se a pessoa sabia alguma senha das contas acima, troque.
- **Todo mês:** em Mais → Usuários, confira se só tem gente que trabalha aí, cada um com o papel certo.
- **A cada 3 meses:** teste restaurar um backup (com ajuda técnica) e veja se as notificações e a IA continuam funcionando.

## 4. Se algo der errado (incidente)

Exemplos: celular de vendedor roubado com o app aberto, senha vazada, alguém viu dados que não devia, chave da Anthropic exposta.

1. **Conter (na hora).**
   - Usuário comprometido: desative em Mais → Usuários. A sessão para de funcionar na próxima ação.
   - Chave exposta: gere outra (Anthropic, Supabase ou VAPID), troque na Vercel e faça Redeploy. Depois apague a chave antiga.
   - Senha do banco exposta: Supabase → Database → *Reset database password*, e atualize o segredo `SUPABASE_DB_URL` no GitHub.
2. **Entender.** Em `auditoria` dá para ver tudo o que aquele usuário fez, com antes e depois. Anote o que foi visto ou alterado, desde quando e de quem são os dados.
3. **Corrigir.** Desfaça alterações indevidas (estoque, sempre por movimento de ajuste com motivo) ou restaure o backup.
4. **Comunicar (LGPD).** Se dados pessoais de clientes ou funcionários foram expostos **e** isso pode causar dano relevante (por exemplo, CPF com dados financeiros, ou muitos registros), é preciso avisar a ANPD e as pessoas afetadas. O prazo é de 3 dias úteis; empresas de pequeno porte têm prazo em dobro. O formulário fica no site da ANPD (gov.br/anpd). Veja [lgpd.md](lgpd.md#5-incidentes).
5. **Registrar.** Mesmo que não precise avisar ninguém, anote o que houve na tabela da seção 5 do [lgpd.md](lgpd.md). A lei pede guardar esse registro por 5 anos.
