-- JÁ APLICADO em 10/12/2026: (1) site oficial das empresas da carteira inicial (conferido que o endereço existe;
-- só preenche vazio); e-mail geral do site vai na observação, não no "e-mail de compras".
-- (2) "DMAE Poços de Caldas" estava duas vezes (manual nº 28 e captado pelo CNPJ nº 78): fica a captada, com o nome curto
-- e a observação da manual; a 28 sai (sem contatos no histórico).
-- O e-mail/telefone dos 6 editais já lidos foi gravado por public.registrar_contatos_editais (migração 93).
update public.prospeccao p set site = coalesce(nullif(p.site, ''), v.site)
from (values
 (6,'https://www.embasa.ba.gov.br'),(7,'https://www.cesan.com.br'),(3,'https://www.saneago.com.br'),
 (5,'https://www.copasa.com.br'),(4,'https://sanesul.ms.gov.br'),(36,'https://www.aguascuiaba.com.br'),
 (2,'https://www.sanepar.com.br'),(1,'https://www.sabesp.com.br'),(27,'https://saae.sp.gov.br'),
 (15,'https://www.casal.al.gov.br'),(10,'https://www.cagece.com.br'),(8,'https://www.caesb.df.gov.br'),
 (37,'https://www.aguasguariroba.com.br'),(13,'https://www.cagepa.pb.gov.br'),(9,'https://www.compesa.com.br'),
 (43,'https://www.aguasdorio.com.br'),(16,'https://www.cedae.com.br'),(42,'https://www.grupoaguasdobrasil.com.br'),
 (14,'https://www.caern.rn.gov.br'),(12,'https://www.corsan.com.br'),(11,'https://www.casan.com.br'),
 (32,'https://saaeatibaia.com.br'),(30,'https://www.saaesorocaba.sp.gov.br'),(29,'https://daejundiai.com.br'),
 (40,'https://www.igua.com.br'),(38,'https://www.aegea.com.br'),(39,'https://www.brkambiental.com.br'),
 (41,'https://www.gsinimabrasil.com.br'),(45,'https://www.aguasdemanaus.com.br'),(19,'https://cosama.am.gov.br'),
 (21,'https://caesa.ap.gov.br'),(17,'https://www.caema.ma.gov.br'),(34,'https://www.saaesetelagoas.com.br'),
 (18,'https://www.cosanpa.pa.gov.br'),(46,'https://www.aguasdeteresina.com.br'),(44,'https://www.prolagos.com.br'),
 (20,'https://caerd.ro.gov.br')
) v(id, site) where p.id = v.id;

update public.prospeccao set observacoes = concat_ws(E'\n', nullif(observacoes, ''), 'Contato geral do site (não é de compras): ' || v.e)
from (values (29,'falecomadae@daejundiai.com.br'),(34,'sac@saaesetelagoas.com.br'),
             (18,'atendimentoaocliente@cosanpa.pa.gov.br'),(20,'dac.caerd@gmail.com')) v(id, e)
where prospeccao.id = v.id;

update public.prospeccao p set observacoes = concat_ws(E'\n', p.observacoes, (select observacoes from public.prospeccao where id = 28))
 where p.cnpj = '17851361000144';
delete from public.prospeccao where id = 28 and origem = 'MANUAL'
  and not exists (select 1 from public.prospeccao_contatos c where c.prospeccao_id = 28);
update public.prospeccao set nome = 'DMAE Poços de Caldas' where cnpj = '17851361000144';
