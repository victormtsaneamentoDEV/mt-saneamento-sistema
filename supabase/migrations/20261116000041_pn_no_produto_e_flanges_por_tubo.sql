-- PN no cadastro do produto e flanges por tubo (Victor, 16/11/2026: "flange-flange são 2 flanges usadas (com sua DN
-- específica), flange-ponta só 1 flange; e colocar PN nos itens que têm DN para ficar mais fácil de ver").
--
-- 1) produtos.pn ("10", "10/16", "16", "25"…), preenchido pelo código PAM (".10/16" da tabela vigente) ou pelo "PN …"
--    da descrição. Peças de junta elástica (JGS), anéis etc. ficam sem PN. Aparece na lista/ficha do estoque.
-- 2) Flanges por tubo fabricado: flange-flange 2; flange-ponta e flange-bolsa 1; a aba de vedação NÃO conta.
-- 3) A flange do estoque é achada pela categoria FLANGE AVULSO + DN + PN (campo PN; se vazio, o "PN" da descrição).

alter table public.produtos add column if not exists pn text
  check (pn is null or pn ~ '^[0-9]+(/[0-9]+)*$');
comment on column public.produtos.pn is 'Pressão nominal (PN 10, 10/16, 16, 25…). Vazio = não se aplica (JGS, anéis…).';

update public.produtos p
   set pn = coalesce(
         (select (regexp_match(i.descricao, '^\S+\s+[A-Z][A-Z0-9_\-]*\.([0-9/]+)'))[1]
            from public.tabelas_preco_itens i
           where i.tabela_id = (select v.id from public.tabelas_vigentes v join public.tabelas_preco t on t.id = v.id
                                 where t.marca_id = 1 and t.modalidade = 'CIF' limit 1)
             and i.codigo = p.codigo_sap),
         replace((regexp_match(upper(p.descricao), 'PN\s*([0-9]+(?:\s*/\s*[0-9]+)*)'))[1], ' ', ''))
 where p.pn is null and p.excluido_em is null;

-- Estoque (lista e ficha) com o PN no fim das colunas.
create or replace view public.estoque_produtos with (security_invoker = true) as
 SELECT p.id, p.codigo, p.descricao, p.unidade, p.dn, p.medida, p.tipo, p.modelo, p.categoria_id, c.nome AS categoria,
    p.estoque_minimo, p.ativo, p.em_revisao, p.obs_revisao, p.controla_estoque,
    COALESCE(s.saldo, 0::numeric) AS saldo, s.por_marca,
    CASE
      WHEN COALESCE(s.saldo, 0::numeric) < 0::numeric THEN 'NEGATIVO'::text
      WHEN COALESCE(s.saldo, 0::numeric) = 0::numeric THEN 'ZERADO'::text
      WHEN COALESCE(s.saldo, 0::numeric) <= p.estoque_minimo THEN 'REPOR'::text
      ELSE 'OK'::text
    END AS status,
    COALESCE(s.tem_marca_negativa, false) AS tem_marca_negativa,
    p.pn
   FROM public.produtos p
     LEFT JOIN public.categorias c ON c.id = p.categoria_id
     LEFT JOIN LATERAL ( SELECT sum(sm.saldo) AS saldo,
            jsonb_object_agg(ma.nome, sm.saldo ORDER BY ma.prioridade) FILTER (WHERE sm.saldo <> 0::numeric) AS por_marca,
            bool_or(sm.saldo < 0::numeric) AS tem_marca_negativa
           FROM public.saldos_marca sm JOIN public.marcas ma ON ma.id = sm.marca_id
          WHERE sm.produto_id = p.id) s ON true
  WHERE p.excluido_em IS NULL;

create or replace view public.estoque_valorizado with (security_invoker = true) as
 SELECT e.id, e.codigo, e.descricao, e.unidade, e.dn, e.medida, e.tipo, e.modelo, e.categoria_id, e.categoria,
    e.estoque_minimo, e.ativo, e.em_revisao, e.obs_revisao, e.controla_estoque, e.saldo, e.por_marca, e.status,
    e.tem_marca_negativa, cv.custo_com_ipi AS valor_unitario, round(e.saldo * cv.custo_com_ipi, 2) AS valor_total,
    e.pn
   FROM public.estoque_produtos e
     LEFT JOIN LATERAL ( SELECT v.custo_com_ipi FROM public.custos_vigentes v
          WHERE v.produto_id = e.id ORDER BY (v.marca_id IS NULL) DESC, v.custo_com_ipi DESC LIMIT 1) cv ON true;

-- Flanges por tubo: só as extremidades com flange (a aba não conta).
create or replace function public.flanges_do_tubo(descricao text)
returns table (dn integer, pn integer, flanges integer)
language sql immutable set search_path = public as $$
  select m[3]::integer,
         coalesce(split_part(m[2], '/', 1), '10')::integer,
         case m[1] when 'TFL' then 2 when 'TFP' then 1 when 'TFJGS' then 1 else 0 end
    from (select regexp_match(upper(coalesce(descricao, '')), '^\s*TUBO\s+(TFL|TFP|TFJGS|TCL|TK9JGS)(?:AV)?(?:\.([\d/]+))?\s+(\d+)\s+\d+') m) x
   where m is not null
$$;

-- Flange do estoque: categoria FLANGE AVULSO, mesmo DN e a PN pedida (campo PN; se vazio, o "PN" da descrição).
create or replace function public.produto_flange(dn integer, pn integer)
returns uuid
language sql stable set search_path = public as $$
  select p.id
    from public.produtos p join public.categorias c on c.id = p.categoria_id
   where c.nome = 'FLANGE AVULSO' and p.ativo and p.excluido_em is null and p.dn = produto_flange.dn
     and (coalesce(p.pn, (regexp_match(upper(p.descricao), 'PN\s*([\d/]+)'))[1]) is null
          or pn::text = any (string_to_array(coalesce(p.pn, (regexp_match(upper(p.descricao), 'PN\s*([\d/]+)'))[1]), '/')))
   order by (coalesce(p.pn, (regexp_match(upper(p.descricao), 'PN\s*([\d/]+)'))[1]) is not null) desc, p.descricao
   limit 1
$$;

notify pgrst, 'reload schema';
