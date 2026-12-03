-- JÁ APLICADO em 03/12/2026. Não rodar de novo.
-- Victor (tabela "Campo de Diâmetro Externo DE": A 49–71, B 62–84, C 80–102, D 97–127, E 123–153, F 151–181, H 211–241,
-- J 260–290, K 306–336): Ultralink e Ultraquick com a letra do tipo e o DN antes do resto do nome, ex.:
-- "ULTRAQUICK NG DE 97 A 127" → "ULTRAQUICK D DN 100 NG DE 97 A 127". Letra e DN tirados da figura PAM (…NGD… 100);
-- o campo DN também foi preenchido. 17 itens. Ficou como estava: ULTRALINK "75/125" (sem código PAM).
begin;
create temp table r on commit drop as
select p.id, m[1] letra, m[2]::int dn,
  regexp_replace(p.descricao, '^(ULTRA(LINK|QUICK)) ', '\1 ' || m[1] || ' DN ' || m[2] || ' ') depois
from public.produtos p join public.precos_vigentes v on v.codigo = p.codigo_sap and v.marca = 'PAM' and v.modalidade = 'CIF'
cross join lateral regexp_match(v.descricao, 'NG([A-K])\.\S*\s+(\d+)') m
where p.excluido_em is null and p.descricao ~ '^ULTRA(LINK|QUICK) NG DE';
update public.produtos p set descricao = r.depois, dn = r.dn from r where r.id = p.id;
commit;
