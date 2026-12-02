-- Orçamento usa o custo da peça PINTADA da PAM (Victor, 02/12/2026: "SP é sem pintura, o custo fica muito baixo";
-- "coloca no sistema para dar tudo certo na hora de montar o orçamento").
-- O estoque é comprado na versão SP (sem pintura), então o custo do estoque é o da SP. Para orçar, cada código SP
-- da tabela PAM ganha o par pintado: mesma figura sem "_SP" (e sem o "C" de "compra" do começo: CTJGS_SP → TJGS,
-- CLCRJM_SP → LCRJM), mesmos DNs (o pintado pode ter um número a mais, ex.: LCRJM 300 311), nem SP nem XP.
-- Sem par (extremidade flange-bolsa, flange avulso, contra-flange…) → fica o custo SP.
create or replace function public.pam_pintadas(codigos text[], modalidade text default 'CIF')
returns table (codigo_sp text, codigo text, descricao text, preco_com_ipi numeric, ipi numeric)
language sql stable set search_path = public as $$
  with t as (
    select v.codigo, v.descricao, v.preco_com_ipi, v.ipi,
           split_part(v.descricao, ' ', 2) fig,
           regexp_replace(v.descricao, '^\S+\s+\S+\s*', '') nums
      from public.precos_vigentes v
     where v.marca = 'PAM' and v.modalidade::text = pam_pintadas.modalidade
  ), sp as (
    select t.*, upper(regexp_replace(regexp_replace(t.fig, '_SP(?=$|[._])', '', 'g'), '^C(?=[A-Z])', '')) chave
      from t where t.codigo = any(codigos) and t.descricao ~ '_SP(\s|$|[._])'
  )
  select distinct on (sp.codigo) sp.codigo, c.codigo, c.descricao, c.preco_com_ipi, c.ipi
    from sp
    join t c on c.nums ~ ('^' || regexp_replace(sp.nums, '([.()+*?^$|\[\]\\])', '\\\1', 'g') || '(\s|$)')
            and c.descricao !~* '(xp|sp)(mi)?(_|\s|$)'
            and upper(regexp_replace(c.fig, '^C(?=[A-Z])', '')) like sp.chave || '%'
   order by sp.codigo,
            (upper(regexp_replace(c.fig, '^C(?=[A-Z])', '')) = sp.chave) desc,
            length(c.fig), c.preco_com_ipi
$$;
revoke execute on function public.pam_pintadas(text[], text) from public, anon;
grant execute on function public.pam_pintadas(text[], text) to authenticated;
