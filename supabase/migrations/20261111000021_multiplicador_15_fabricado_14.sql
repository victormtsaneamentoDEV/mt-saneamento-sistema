-- Regra de preço definida pelo Victor em 11/11/2026 (proposta URBAN, 09/11/2026, conferida item a item):
--   itens da tabela, do estoque e avulsos: custo × 1,5  (arredondado para cima)
--   tubo fabricado:                       custo × 1,4
--   produtos com multiplicador próprio (anéis × 2) continuam com o deles.
-- Substitui o "÷ 0,60" da migração 20 (as 8 casas do multiplicador continuam).

alter table public.orcamentos alter column multiplicador set default 1.5;

update public.configuracoes
set valor = '1.5'::jsonb,
    descricao = 'Preço com IPI = ARRED.PARA.CIMA(custo com IPI × multiplicador). Padrão 1,5 (tubo fabricado usa multiplicador_fabricado).'
where chave = 'multiplicador_padrao';

insert into public.configuracoes (chave, valor, descricao)
values ('multiplicador_fabricado', '1.4'::jsonb, 'Multiplicador do tubo fabricado (preço = ARRED.PARA.CIMA(custo × 1,4)).')
on conflict (chave) do update set valor = excluded.valor, descricao = excluded.descricao;
