-- Regra de preço confirmada pelo Victor em 11/11/2026 (proposta RIO+ conferida item a item):
--   preço com IPI = ARRED.PARA.CIMA(custo com IPI ÷ 0,60)  →  multiplicador padrão = 1 ÷ 0,60 = 1,66666667
-- Para "÷ 0,60" sair exato (ex.: custo 432,00 → 720, e não 721) o multiplicador passa a ter 8 casas
-- e o arredondamento limpa o ruído na 4ª casa antes de subir para o real inteiro.

drop view public.orcamentos_resumo;

alter table public.produtos        alter column multiplicador type numeric(12, 8);
alter table public.marcas          alter column multiplicador type numeric(12, 8);
alter table public.orcamentos      alter column multiplicador type numeric(12, 8);
alter table public.orcamento_itens alter column multiplicador type numeric(12, 8);

alter table public.orcamentos alter column multiplicador set default 1.66666667;

alter table public.orcamento_itens drop constraint preco_regra;
alter table public.orcamento_itens
  add constraint preco_regra check (preco_com_ipi = ceil(round(custo_com_ipi * multiplicador, 4)));

update public.configuracoes
set valor = '1.66666667'::jsonb,
    descricao = 'Preço com IPI = ARRED.PARA.CIMA(custo com IPI × multiplicador). Padrão 1,66666667 = custo ÷ 0,60.'
where chave = 'multiplicador_padrao';

create view public.orcamentos_resumo with (security_invoker = true) as
select o.*, coalesce(t.total, 0) as total, coalesce(t.itens, 0) as qtd_itens,
       (select coalesce(p.proposta_nome, p.nome) from public.perfis p where p.id = o.vendedor_id) as vendedor_nome_perfil
from public.orcamentos o
left join lateral (
  select sum(round(i.preco_com_ipi * i.quantidade, 2)) as total, count(*) as itens
  from public.orcamento_itens i where i.orcamento_id = o.id
) t on true;

revoke all on public.orcamentos_resumo from anon;
grant select on public.orcamentos_resumo to authenticated;
