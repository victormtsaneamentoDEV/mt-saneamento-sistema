-- Pedido de compra PAM no modelo da MT (Victor, 17/11/2026): os itens que estão acabando aparecem sozinhos, o vendedor
-- só põe as quantidades e o sistema gera o pedido (Excel com a tabela PAM e as fórmulas, e PDF).
--
-- compras.numero_pedido/ano_pedido: "PEDIDO DE COMPRA Nº 033/2026" (continua a numeração da planilha: config
-- pedido_compra_pam.ultimo_numero). Configuração (texto das condições gerais e desconto) fica em
-- configuracoes.pedido_compra_pam: {"desconto": 0.09, "ultimo_numero": {"2026": 32}, "condicoes": "..."}.

alter table public.compras add column if not exists numero_pedido integer;
alter table public.compras add column if not exists ano_pedido integer;
alter table public.compras add column if not exists desconto numeric(5, 4);
create unique index if not exists compras_numero_pedido_uk on public.compras (ano_pedido, numero_pedido) where numero_pedido is not null;

-- Dá o próximo número do ano a uma compra (uma vez só).
create or replace function public.numerar_pedido_compra(compra bigint)
returns integer
language plpgsql security definer set search_path = public as $$
declare
  c public.compras;
  ano integer := extract(year from (now() at time zone 'America/Cuiaba'))::integer;
  cfg jsonb;
  n integer;
begin
  if not public.tem_papel('admin', 'gerente', 'vendas', 'estoque') then
    raise exception 'Seu papel não permite registrar compras.' using errcode = 'insufficient_privilege';
  end if;
  select * into c from public.compras where id = compra for update;
  if not found then raise exception 'Compra não encontrada.' using errcode = 'no_data_found'; end if;
  if c.numero_pedido is not null then return c.numero_pedido; end if;
  perform pg_advisory_xact_lock(hashtext('pedido-compra:' || ano));
  select valor into cfg from public.configuracoes where chave = 'pedido_compra_pam';
  select greatest(coalesce(max(numero_pedido), 0), coalesce((cfg -> 'ultimo_numero' ->> ano::text)::integer, 0)) + 1 into n
    from public.compras where ano_pedido = ano;
  update public.compras
     set numero_pedido = n, ano_pedido = ano, desconto = coalesce((cfg ->> 'desconto')::numeric, 0.09)
   where id = compra;
  return n;
end $$;
revoke execute on function public.numerar_pedido_compra(bigint) from public, anon;
grant execute on function public.numerar_pedido_compra(bigint) to authenticated;

insert into public.configuracoes (chave, valor, descricao)
values ('pedido_compra_pam', '{"desconto": 0.09, "ultimo_numero": {"2026": 32}, "condicoes": ""}'::jsonb,
        'Pedido de compra PAM: desconto sobre a tabela, último número da planilha por ano e texto das condições gerais')
on conflict (chave) do nothing;

notify pgrst, 'reload schema';
