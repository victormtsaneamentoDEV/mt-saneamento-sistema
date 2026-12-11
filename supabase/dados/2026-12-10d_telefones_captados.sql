-- JÁ APLICADO em 10/12/2026: telefones públicos (Receita, via BrasilAPI) dos 8 compradores captados; só preenche vazio.
update public.prospeccao p set telefone = coalesce(nullif(p.telefone,''), v.tel), enriquecido_em = now()
from (values
 ('44699908000100','(19) 541-9622 (número antigo da Receita)'),
 ('21572243000174',null),
 ('46465126000132','(18) 3851-9000'),
 ('19116243000118','(38) 251-1583 (número antigo da Receita)'),
 ('82568221000125','(48) 524-0837 (número antigo da Receita)'),
 ('17851361000144','(35) 3697-0600 / (35) 9811-1957'),
 ('46675997000180',null),
 ('14934498000174','(27) 9695-4891')
) v(cnpj, tel) where p.cnpj = v.cnpj;
