-- JÁ APLICADO em 02/12/2026. Não rodar de novo.
-- Victor preencheu à mão a folha "Categorias com itens SEM MARCA" (49 categorias, 289 itens, 18.412 peças) e explicou:
-- onde escreveu "PAM/ANGOLINI" (curvas, tês, reduções, luva de correr JM) vale a regra: DN ≤ 300 PAM, acima ANGOLINI
-- (DN principal = primeiro número da medida). Redução ponta-bolsa ficou em branco na folha → mesma regra (conexão).
-- Respostas: parafuso sextavado "FP/MGM" → FP agora; retenção dupla "MP VÁLVULAS/PAM" → PAM agora; válvulas R23 > DN 300
-- "PAM/R2SAN" → PAM agora (na recontagem dividem). Cadastradas as marcas MGM, MP VÁLVULAS e R2SAN para isso.
-- Filtro Y/Flap "VCB/ANGOLINI" → VCB. Luva de correr JM tinha "PAM/ANGOLINI/LOT?": DN 600 e 800 → ANGOLINI pela regra.
-- KIT FLANGE ("tira do sistema"): saldo zerado com motivo e os 2 itens excluídos.
-- Categoria "VBW. DUPLA PORTINHOLA" → "VALVULA RETENÇÃO" (descrições "VBW.DP DN …" → "VALVULA RETENÇÃO DUPLA PORTINHOLA DN …").
-- O saldo SEM MARCA de cada item vai para a marca (corrigir_saldo: sem marca 0, marca = o que já tinha + o sem marca).
begin;
insert into public.marcas (nome)
select m from unnest(array['MGM','MP VÁLVULAS','R2SAN','VCB','LAO','FUNDIÇÃO MEDEIROS','SUZER','A.R.I.']) m
where not exists (select 1 from public.marcas where nome = m);

create temp table regra (cat text, marca text);  -- marca = 'DN' → PAM até DN 300, ANGOLINI acima
insert into regra values
 ('ANEL ABF C/ ALMA METALICA','PAM'),('ANEL DE JUNTA MECANICA','CBI'),('ANEL JGS','CBI'),
 ('CURVA C11 FF','DN'),('CURVA C11 JGS','DN'),('CURVA C22 FF','DN'),('CURVA C22 JGS','DN'),('CURVA C45 FF','DN'),
 ('CURVA C45 JGS','DN'),('CURVA C90FF','DN'),('CURVA C90 FF','DN'),('CURVA C90 JGS','DN'),
 ('EXTREMIDADE FLANGE BOLSA','PAM'),('EXTREMIDADE FLANGE PONTA','PAM'),('EXTREMIDADE FLANGE PONTA C/ ABA DE VEDAÇÃO','PAM'),
 ('FILTRO Y','VCB'),('FLAP','VCB'),
 ('HIDROMETRO MULTI JATO','LAO'),('HIDROMETRO UNI JATO','LAO'),('HIDROMETRO WH COMPLETO C/CONEXÃO','LAO'),('MEDIDOR DE GÁS','LAO'),
 ('JDTA','PAM'),('JUNTA GIBAULT','FANUEL'),('LUVA DE CORRER JM','DN'),
 ('LUVA FLEXÍVEL ROSCA EXTERNA','FUNDIÇÃO MEDEIROS'),('UNIÃO FLEXÍVEL ROSCA INTERNA','FUNDIÇÃO MEDEIROS'),
 ('PARAFUSO SEXTAVADO AÇO GALVANIZADO A FOGO','FP PARAFUSOS'),('PARAFUSO T POLIDO','FP PARAFUSOS'),
 ('PEDESTAL PARA BOMBA','SUZER'),
 ('REDUÇÃO FLANGEADA CONCENTRICA','DN'),('REDUÇÃO FLANGEADA EXCÊNTRICA','DN'),('REDUÇÃO PONTA BOLSA JGS','DN'),
 ('TOCO','PAM'),('TÊ JGS','DN'),('TÊ JGSF','DN'),('ULTRA PEAD','PAM'),('ULTRALINK','PAM'),('ULTRAQUICK','PAM'),
 ('VALVULA EURO 21','PAM'),('VALVULA EURO 23','PAM'),('VALVULA EURO 25','PAM'),('VALVULA R23 GTW','PAM'),
 ('VALVULA R24 GTW','PAM'),('VALVULA VRPUS','PAM'),('VBW ALAVANCA','PAM'),('VBW. DUPLA PORTINHOLA','PAM'),
 ('VENTOSA VTF EM Y','ANGOLINI'),('VENTOSA VTF NYLON TRIPICE FUNÇÃO ESGOTO','A.R.I.'),('VOLANTE','PAM');

create temp table sal as
select produto_id, marca_id, sum(public.sinal_movimento(tipo) * quantidade) saldo from public.movimentos group by 1, 2;

create temp table plano as
select p.id, p.descricao, c.nome cat, s.saldo sem,
       m.id marca_id, m.nome marca,
       coalesce((select x.saldo from sal x where x.produto_id = p.id and x.marca_id = m.id), 0) ja
from sal s join public.produtos p on p.id = s.produto_id join public.categorias c on c.id = p.categoria_id
join regra r on r.cat = c.nome
cross join lateral (select coalesce((regexp_match(p.descricao, '(\d+)\s*X\s*\d'))[1]::int, p.dn) dnp) d
join public.marcas m on m.nome = case when r.marca <> 'DN' then r.marca when d.dnp > 300 then 'ANGOLINI' else 'PAM' end
where s.marca_id = 5 and s.saldo > 0 and p.excluido_em is null and p.ativo;

create temp table kit as
select p.id, s.saldo from sal s join public.produtos p on p.id = s.produto_id join public.categorias c on c.id = p.categoria_id
where c.nome = 'KIT FLANGE' and s.marca_id = 5 and s.saldo > 0 and p.excluido_em is null;
grant select on plano, kit to authenticated;

set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
select count(*) from (
  select public.corrigir_saldo(id, jsonb_build_array(jsonb_build_object('marca_id', 5, 'saldo', 0),
                                                    jsonb_build_object('marca_id', marca_id, 'saldo', ja + sem)),
                               'Marca da folha "itens sem marca": ' || marca || ' (Victor, 02/12/2026)') from plano) x;
select count(*) from (
  select public.corrigir_saldo(id, '[{"marca_id":5,"saldo":0}]'::jsonb, 'Retirado do sistema (Victor, 02/12/2026: "esses kit flange tira do sistema")')
  from kit) y;
reset role;
update public.produtos set ativo = false, excluido_em = now() where id in (select id from kit);
update public.categorias set nome = 'VALVULA RETENÇÃO' where nome = 'VBW. DUPLA PORTINHOLA';
update public.produtos set descricao = regexp_replace(descricao, '^VBW\.DP', 'VALVULA RETENÇÃO DUPLA PORTINHOLA')
 where descricao ~ '^VBW\.DP' and excluido_em is null;
commit;
