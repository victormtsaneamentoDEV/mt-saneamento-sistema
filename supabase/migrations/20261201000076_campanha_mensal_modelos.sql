-- Campanha passa a MENSAL no plano grátis do Resend (Victor, 01/12/2026: "pode ser mensal"): cerca de 45 e-mails por
-- dia útil, cada cliente recebe 1 vez a cada ~28 dias; a arte muda a cada mês (modelo gravado em cada envio).
alter table public.campanha_envios drop constraint if exists campanha_envios_tipo_check;
alter table public.campanha_envios add constraint campanha_envios_tipo_check check (tipo in ('TESTE', 'SEMANAL', 'CAMPANHA'));
alter table public.campanha_envios add column if not exists modelo text;
update public.configuracoes
   set valor = jsonb_build_object('ativa', false, 'lote', 45, 'dias_entre_envios', 28, 'hora', 9,
                                  'remetente', 'MT Saneamento <contato@mtsaneamento.com.br>'),
       descricao = 'E-mail mensal de apresentação aos clientes (liga só depois do teste aprovado)'
 where chave = 'campanha_email';
