-- Nota fiscal emitida pelo sistema — PERÍODO DE TESTE (Victor, 17/12/2026: "vai criando essa área no sistema para elas
-- trabalharem em período de teste com uma nota gerada fictícia… se der certo a gente pega esse certificado A1").
-- O sistema monta a nota a partir do pedido (itens e preços do orçamento aprovado), sugere NCM e CFOP e calcula os
-- impostos; elas conferem, mudam o que precisar e "emitem" em TESTE (número próprio, DANFE com "SEM VALOR FISCAL").
-- Nada vai para a Sefaz. Quando entrar o certificado A1 + serviço de emissão, a mesma nota passa a ir para produção.
-- Regras de imposto (iguais às do preço, conferir com o contador antes de produção):
--   ICMS: entrega em MT (ou sem UF) 17% com base reduzida em 85%; fora de MT 12% com base reduzida em 70%;
--         não contribuinte: IPI entra na base. CST 20 (com redução de base).
--   IPI por fora (alíquota do item); PIS 0,65% e COFINS 3% sobre (valor dos produtos − ICMS), CST 01.
--   CFOP: tubo/toco fabricado (origem FABRICADO) = industrializado (x101 / 6107 não contribuinte fora de MT);
--         demais = revenda (x102 / 6108 não contribuinte fora de MT). Dentro de MT 5xxx, fora 6xxx.

create table if not exists public.notas_fiscais (
  id bigint generated always as identity primary key,
  pedido_id bigint not null references public.pedidos(id) on delete cascade,
  ambiente text not null default 'TESTE' check (ambiente in ('TESTE', 'PRODUCAO')),
  status text not null default 'RASCUNHO' check (status in ('RASCUNHO', 'EMITIDA', 'CANCELADA')),
  numero integer,
  serie text not null default 'T',
  natureza text not null default 'VENDA DE MERCADORIA',
  emitida_em timestamptz,
  cliente_nome text,
  cliente_documento text,
  cliente_ie text,
  cliente_endereco text,
  cliente_bairro text,
  cliente_cidade text,
  cliente_uf text,
  cliente_cep text,
  contribuinte boolean,
  condicao_pagamento text,
  informacoes text,
  valor_produtos numeric(14,2) not null default 0,
  valor_ipi numeric(14,2) not null default 0,
  base_icms numeric(14,2) not null default 0,
  valor_icms numeric(14,2) not null default 0,
  valor_pis numeric(14,2) not null default 0,
  valor_cofins numeric(14,2) not null default 0,
  valor_total numeric(14,2) not null default 0,
  cancelada_em timestamptz,
  motivo_cancelamento text,
  criado_por uuid default auth.uid() references auth.users(id),
  criado_em timestamptz not null default now(),
  unique (ambiente, serie, numero)
);
create index if not exists notas_fiscais_pedido on public.notas_fiscais(pedido_id);

create table if not exists public.notas_fiscais_itens (
  id bigint generated always as identity primary key,
  nota_id bigint not null references public.notas_fiscais(id) on delete cascade,
  ordem integer not null,
  produto_id uuid references public.produtos(id),
  codigo text,
  descricao text not null,
  ncm text,
  cfop text not null,
  industrializado boolean not null default false,
  unidade text not null,
  quantidade numeric(14,4) not null,
  valor_unitario numeric(14,4) not null,
  valor_produtos numeric(14,2) not null,
  aliquota_ipi numeric(8,4) not null default 0,
  valor_ipi numeric(14,2) not null default 0,
  aliquota_icms numeric(8,4) not null default 0,
  reducao_icms numeric(8,4) not null default 0,
  base_icms numeric(14,2) not null default 0,
  valor_icms numeric(14,2) not null default 0,
  valor_pis numeric(14,2) not null default 0,
  valor_cofins numeric(14,2) not null default 0
);
create index if not exists notas_fiscais_itens_nota on public.notas_fiscais_itens(nota_id);

alter table public.notas_fiscais enable row level security;
alter table public.notas_fiscais_itens enable row level security;
drop policy if exists notas_fiscais_ver on public.notas_fiscais;
create policy notas_fiscais_ver on public.notas_fiscais for select to authenticated
  using (exists (select 1 from public.pedidos p where p.id = pedido_id));
drop policy if exists notas_fiscais_itens_ver on public.notas_fiscais_itens;
create policy notas_fiscais_itens_ver on public.notas_fiscais_itens for select to authenticated
  using (exists (select 1 from public.notas_fiscais n where n.id = nota_id));
grant select on public.notas_fiscais, public.notas_fiscais_itens to authenticated;

-- Quem mexe nas notas.
create or replace function public.pode_emitir_nota(ped bigint) returns void
language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  if not public.tem_papel('admin', 'gerente', 'vendas', 'estoque', 'logistica') then
    raise exception 'Só Logística, Estoque, Vendas, Gerente e Admin mexem na nota.';
  end if;
  select vendedor_id into v from public.pedidos where id = ped;
  if not found then raise exception 'Pedido não encontrado.'; end if;
  if public.tem_papel('vendas') and not public.tem_papel('admin', 'gerente', 'logistica', 'estoque') and v <> auth.uid() then
    raise exception 'Pedido de outro vendedor.';
  end if;
end $$;
revoke execute on function public.pode_emitir_nota(bigint) from public, anon, authenticated;

-- NCM sugerido pela descrição (tabela da MT por categoria, Victor 15/12/2026), quando o produto não tem NCM.
create or replace function public.ncm_pela_descricao(d text) returns text
language sql immutable set search_path = public as $$
  select case
    when d ~* '^\s*(TUBO|TOCO)' then '73063090'
    when d ~* '(KIT PARAFUSO|PARAFUSO)' then '73181500'
    when d ~* '^\s*(ANEL|ARRUELA)' then '40169300'
    when d ~* '(TAMP)' then '73251000'
    when d ~* '(VENTOSA|VTF)' then '84814000'
    when d ~* '(VAL-RET|RETEN|VRPUS|VRPD)' then '84813000'
    when d ~* '(VBW|BORBOLETA)' then '84818092'
    when d ~* '(RSGV|GAVETA|R23|EURO)' then '84818093'
    when d ~* '(HIDR[OÔ]METRO)' then '90282010'
    when d ~* '(VOLANTE|FILTRO)' then '84819090'
    when d ~* '(CURVA|T[EÊ]|RED|EXTREM|FLANGE|JUNTA|JDTA|LUVA|COLAR|ULTRA|JOELHO|CAP|CARRETEL|PLACA|CRUZETA|ADAPTADOR)' then '73072200'
  end
$$;

-- Recalcula os impostos dos itens e os totais da nota.
create or replace function public.recalcular_nota_fiscal(nf bigint) returns void
language plpgsql security definer set search_path = public as $$
declare n public.notas_fiscais; dentro boolean; aliq numeric; red numeric;
begin
  select * into n from public.notas_fiscais where id = nf;
  dentro := coalesce(n.cliente_uf, 'MT') = 'MT';
  aliq := case when dentro then 0.17 else 0.12 end;
  red := case when dentro then 0.85 else 0.70 end;
  update public.notas_fiscais_itens i set
    valor_produtos = round(i.quantidade * i.valor_unitario, 2),
    valor_ipi = round(round(i.quantidade * i.valor_unitario, 2) * i.aliquota_ipi, 2),
    aliquota_icms = aliq, reducao_icms = red,
    base_icms = round((round(i.quantidade * i.valor_unitario, 2)
                       + case when coalesce(n.contribuinte, false) then 0 else round(round(i.quantidade * i.valor_unitario, 2) * i.aliquota_ipi, 2) end) * (1 - red), 2)
  where i.nota_id = nf;
  update public.notas_fiscais_itens i set valor_icms = round(i.base_icms * i.aliquota_icms, 2) where i.nota_id = nf;
  update public.notas_fiscais_itens i set
    valor_pis = round((i.valor_produtos - i.valor_icms) * 0.0065, 2),
    valor_cofins = round((i.valor_produtos - i.valor_icms) * 0.03, 2)
  where i.nota_id = nf;
  update public.notas_fiscais f set
    valor_produtos = t.p, valor_ipi = t.ipi, base_icms = t.b, valor_icms = t.icms, valor_pis = t.pis, valor_cofins = t.cof,
    valor_total = t.p + t.ipi
  from (select coalesce(sum(valor_produtos), 0) p, coalesce(sum(valor_ipi), 0) ipi, coalesce(sum(base_icms), 0) b,
               coalesce(sum(valor_icms), 0) icms, coalesce(sum(valor_pis), 0) pis, coalesce(sum(valor_cofins), 0) cof
          from public.notas_fiscais_itens where nota_id = nf) t
  where f.id = nf;
end $$;
revoke execute on function public.recalcular_nota_fiscal(bigint) from public, anon, authenticated;

-- CFOP pela regra (dentro/fora de MT, contribuinte, industrializado).
create or replace function public.cfop_sugerido(uf text, contribuinte boolean, industrializado boolean) returns text
language sql immutable set search_path = public as $$
  select case
    when coalesce(uf, 'MT') = 'MT' then case when industrializado then '5101' else '5102' end
    when coalesce(contribuinte, false) then case when industrializado then '6101' else '6102' end
    else case when industrializado then '6107' else '6108' end
  end
$$;

-- Gera a nota (rascunho de TESTE) a partir do pedido: cliente do cadastro, itens e preços do orçamento aprovado.
create or replace function public.gerar_nota_teste(ped bigint) returns bigint
language plpgsql security definer set search_path = public as $$
declare p public.pedidos; o public.orcamentos; c public.clientes; nf bigint;
begin
  perform public.pode_emitir_nota(ped);
  select * into p from public.pedidos where id = ped;
  if p.etapa = 'CANCELADO' then raise exception 'Pedido cancelado.'; end if;
  if exists (select 1 from public.notas_fiscais where pedido_id = ped and status = 'RASCUNHO') then
    raise exception 'Este pedido já tem uma nota em rascunho.';
  end if;
  select * into o from public.orcamentos where id = p.orcamento_id;
  select * into c from public.clientes where id = coalesce(p.cliente_id, o.cliente_id);
  insert into public.notas_fiscais (pedido_id, cliente_nome, cliente_documento, cliente_ie, cliente_endereco, cliente_bairro,
                                    cliente_cidade, cliente_uf, cliente_cep, contribuinte, condicao_pagamento, informacoes)
  values (ped, coalesce(c.razao_social, o.cliente_nome, p.cliente_nome), coalesce(c.documento, o.cliente_documento),
          coalesce(c.ie, o.cliente_ie), c.endereco, c.bairro, coalesce(c.cidade, o.entrega_cidade), coalesce(c.uf, o.entrega_uf),
          c.cep, coalesce(o.cliente_contribuinte, c.contribuinte_icms, false), o.condicao_pagamento,
          concat_ws(' ', 'Pedido nº ' || p.numero || '.',
                    case when o.obra is not null then 'Obra: ' || o.obra || '.' end,
                    case when o.entrega_cidade is not null then 'Entrega: ' || concat_ws(' - ', o.entrega_endereco, o.entrega_cidade, o.entrega_uf) || '.' end))
  returning id into nf;
  insert into public.notas_fiscais_itens (nota_id, ordem, produto_id, codigo, descricao, ncm, cfop, industrializado, unidade,
                                          quantidade, valor_unitario, valor_produtos, aliquota_ipi)
  select nf, row_number() over (order by i.ordem), i.produto_id, coalesce(pr.codigo, i.codigo_fornecedor), i.descricao,
         coalesce(nullif(pr.ncm, ''), public.ncm_pela_descricao(i.descricao)),
         public.cfop_sugerido(coalesce(c.uf, o.entrega_uf), coalesce(o.cliente_contribuinte, c.contribuinte_icms, false), i.origem = 'FABRICADO'),
         i.origem = 'FABRICADO', i.unidade, i.quantidade,
         round(i.preco_com_ipi / (1 + coalesce(i.aliquota_ipi, 0)), 4), 0, coalesce(i.aliquota_ipi, 0)
    from public.orcamento_itens i left join public.produtos pr on pr.id = i.produto_id
   where i.orcamento_id = o.id and i.junta_de_item_id is null
   order by i.ordem;
  if not found then raise exception 'O orçamento do pedido não tem itens.'; end if;
  perform public.recalcular_nota_fiscal(nf);
  insert into public.pedido_eventos (pedido_id, tipo, texto, usuario_id)
  values (ped, 'COMENTARIO', 'Nota fiscal de TESTE gerada (rascunho).', auth.uid());
  return nf;
end $$;
revoke execute on function public.gerar_nota_teste(bigint) from public, anon;
grant execute on function public.gerar_nota_teste(bigint) to authenticated;

-- Ajustes no rascunho: item (NCM, CFOP, descrição) e cabeçalho (natureza, pagamento, informações, contribuinte).
create or replace function public.ajustar_item_nota(item bigint, ncm text, cfop text, descricao text) returns void
language plpgsql security definer set search_path = public as $$
declare n public.notas_fiscais;
begin
  select f.* into n from public.notas_fiscais f join public.notas_fiscais_itens i on i.nota_id = f.id where i.id = item;
  if n.id is null then raise exception 'Item não encontrado.'; end if;
  perform public.pode_emitir_nota(n.pedido_id);
  if n.status <> 'RASCUNHO' then raise exception 'Só dá para mudar a nota em rascunho.'; end if;
  if ncm is not null and regexp_replace(ncm, '\D', '', 'g') !~ '^\d{8}$' then raise exception 'NCM tem 8 números.'; end if;
  if cfop is not null and cfop !~ '^[1-7]\d{3}$' then raise exception 'CFOP tem 4 números.'; end if;
  update public.notas_fiscais_itens i set
    ncm = coalesce(regexp_replace(ajustar_item_nota.ncm, '\D', '', 'g'), i.ncm),
    cfop = coalesce(ajustar_item_nota.cfop, i.cfop),
    descricao = coalesce(nullif(trim(ajustar_item_nota.descricao), ''), i.descricao)
  where i.id = item;
end $$;
revoke execute on function public.ajustar_item_nota(bigint, text, text, text) from public, anon;
grant execute on function public.ajustar_item_nota(bigint, text, text, text) to authenticated;

create or replace function public.ajustar_nota(nf bigint, natureza text, condicao text, informacoes text, contribuinte boolean) returns void
language plpgsql security definer set search_path = public as $$
declare n public.notas_fiscais;
begin
  select * into n from public.notas_fiscais where id = nf;
  if n.id is null then raise exception 'Nota não encontrada.'; end if;
  perform public.pode_emitir_nota(n.pedido_id);
  if n.status <> 'RASCUNHO' then raise exception 'Só dá para mudar a nota em rascunho.'; end if;
  update public.notas_fiscais set
    natureza = coalesce(nullif(trim(ajustar_nota.natureza), ''), notas_fiscais.natureza),
    condicao_pagamento = ajustar_nota.condicao,
    informacoes = ajustar_nota.informacoes,
    contribuinte = ajustar_nota.contribuinte
  where id = nf;
  -- Mudou o contribuinte: CFOP volta à sugestão e os impostos são refeitos.
  if ajustar_nota.contribuinte is distinct from n.contribuinte then
    update public.notas_fiscais_itens i set cfop = public.cfop_sugerido(n.cliente_uf, ajustar_nota.contribuinte, i.industrializado)
     where i.nota_id = nf;
  end if;
  perform public.recalcular_nota_fiscal(nf);
end $$;
revoke execute on function public.ajustar_nota(bigint, text, text, text, boolean) from public, anon;
grant execute on function public.ajustar_nota(bigint, text, text, text, boolean) to authenticated;

-- "Emitir" em TESTE: confere os dados, dá o número (série T, sequência própria) e trava a nota.
create or replace function public.emitir_nota_teste(nf bigint) returns integer
language plpgsql security definer set search_path = public as $$
declare n public.notas_fiscais; num integer; falta text;
begin
  select * into n from public.notas_fiscais where id = nf for update;
  if n.id is null then raise exception 'Nota não encontrada.'; end if;
  perform public.pode_emitir_nota(n.pedido_id);
  if n.status <> 'RASCUNHO' then raise exception 'Esta nota já foi emitida ou cancelada.'; end if;
  select string_agg(x, ', ') into falta from (
    select 'CNPJ/CPF do cliente' x where coalesce(regexp_replace(n.cliente_documento, '\D', '', 'g'), '') !~ '^(\d{11}|\d{14})$'
    union all select 'endereço do cliente' where coalesce(trim(n.cliente_endereco), '') = ''
    union all select 'cidade/UF do cliente' where coalesce(trim(n.cliente_cidade), '') = '' or coalesce(n.cliente_uf, '') !~ '^[A-Z]{2}$'
    union all select 'NCM do item ' || ordem from public.notas_fiscais_itens where nota_id = nf and coalesce(ncm, '') !~ '^\d{8}$'
  ) f;
  if falta is not null then raise exception 'Falta: %.', falta; end if;
  select coalesce(max(numero), 0) + 1 into num from public.notas_fiscais where ambiente = n.ambiente and serie = n.serie;
  update public.notas_fiscais set status = 'EMITIDA', numero = num, emitida_em = now() where id = nf;
  insert into public.pedido_eventos (pedido_id, tipo, texto, usuario_id)
  values (n.pedido_id, 'COMENTARIO', 'Nota fiscal de TESTE nº ' || num || ' emitida (R$ ' || n.valor_total || '). Sem valor fiscal.', auth.uid());
  return num;
end $$;
revoke execute on function public.emitir_nota_teste(bigint) from public, anon;
grant execute on function public.emitir_nota_teste(bigint) to authenticated;

-- Cancelar (emitida) ou descartar (rascunho).
create or replace function public.cancelar_nota_teste(nf bigint, motivo text) returns void
language plpgsql security definer set search_path = public as $$
declare n public.notas_fiscais;
begin
  select * into n from public.notas_fiscais where id = nf;
  if n.id is null then raise exception 'Nota não encontrada.'; end if;
  perform public.pode_emitir_nota(n.pedido_id);
  if n.status = 'RASCUNHO' then
    delete from public.notas_fiscais where id = nf;
    return;
  end if;
  if n.status = 'CANCELADA' then raise exception 'Nota já cancelada.'; end if;
  if length(coalesce(trim(motivo), '')) < 15 then raise exception 'Escreva o motivo (pelo menos 15 letras, como pede a Sefaz).'; end if;
  update public.notas_fiscais set status = 'CANCELADA', cancelada_em = now(), motivo_cancelamento = trim(motivo) where id = nf;
  insert into public.pedido_eventos (pedido_id, tipo, texto, usuario_id)
  values (n.pedido_id, 'COMENTARIO', 'Nota fiscal de TESTE nº ' || n.numero || ' cancelada: ' || trim(motivo), auth.uid());
end $$;
revoke execute on function public.cancelar_nota_teste(bigint, text) from public, anon;
grant execute on function public.cancelar_nota_teste(bigint, text) to authenticated;
