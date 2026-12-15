-- JÁ APLICADO em 15/12/2026 (Victor: baixa só nos itens com OK; não duplicar).
-- Req 319 itens 4–7 (os tubos fabricados e flanges já saíram em 2026-12-14b).
-- Req 316 já tinha saído tudo (tês, kits = parafusos + anéis ABF, anel JGS); luva LJGS DN 150 não existe no cadastro.
-- Águas de Teresina 4500934153 (conexões galvanizadas/registro latão): nenhum item no cadastro, nada lançado.
insert into movimentos(produto_id,marca_id,tipo,quantidade,motivo,documento,usuario_id)
select v.pid::uuid,(select id from marcas where nome=v.marca),'SAIDA',v.q,'Requerimento 319 (Prime/Antonio): '||v.it,'REQ 319','e7c76f8e-9885-429a-bd17-a3761c36b594'
from (values
 ('14c61dd4-eb87-4419-80d9-9bb9fc6efe5b','PAM',2,'item 4 TE TFF10 150 X 50'),
 ('cebb5d02-1d03-49ff-b97e-274800039b74','ANGOLINI',1,'item 5 FLANGE AVULSO FA10 DN 80'),
 ('2ceb3364-7cc1-496a-8767-edc483483351','ANGOLINI',1,'item 6 VENTOSA VTF DN 50'),
 ('8098159a-5fba-4eb7-a4ab-467e6321850c','PAM',2,'item 7 CURVA C90FF10 DN 80')
) v(pid,marca,q,it);
