-- JÁ APLICADO em 14/12/2026 (Victor: baixa em metros dos tubos fabricados, requerimentos após o 317 da planilha do Taigner).
insert into movimentos(produto_id,marca_id,tipo,quantidade,motivo,documento,usuario_id)
select p.id,(select id from marcas where nome='PAM'),'SAIDA',v.q,v.mot,v.doc,'e7c76f8e-9885-429a-bd17-a3761c36b594'
from (values
 ('E301031-01',23.2,'Fábrica — requerimento 320 (Ambiental Paraná): 4 × TUBO TFP.10 500 5800 (4 × 5,8 m)','REQ 320'),
 ('E341279-02',1.4,'Fábrica — requerimento 319 (Prime/Antonio): TUBO TFL10 DN 80 L 700 + TUBO TFP10 DN 80 L 700 (2 × 0,7 m)','REQ 319')
) v(cod,q,mot,doc) join produtos p on p.codigo=v.cod;

-- Flanges usadas (Victor: "sim da baixa nos flange tbm").
insert into movimentos(produto_id,marca_id,tipo,quantidade,motivo,documento,usuario_id)
select p.id,(select id from marcas where nome=v.marca),'SAIDA',v.q,v.mot,v.doc,'e7c76f8e-9885-429a-bd17-a3761c36b594'
from (values
 ('337792','PAM',4,'Fábrica — requerimento 320 (Ambiental Paraná): flanges p/ 4 × TUBO TFP.10 500 5800 (1 cada)','REQ 320'),
 ('337767','ANGOLINI',3,'Fábrica — requerimento 319 (Prime/Antonio): flanges p/ TFL10 DN 80 (2) + TFP10 DN 80 (1)','REQ 319'),
 ('337770','PAM',4,'Fábrica — requerimento 319 (Prime/Antonio): flanges p/ 2 × TFLAV10 DN 150 L 1000 (2 cada)','REQ 319')
) v(cod,marca,q,mot,doc) join produtos p on p.codigo=v.cod;
