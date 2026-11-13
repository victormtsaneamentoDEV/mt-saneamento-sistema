begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
insert into public.categorias (nome) values ('ANEL DE JUNTA MECANICA') on conflict (nome) do nothing;
insert into public.categorias (nome) values ('ANEL JGS') on conflict (nome) do nothing;
insert into public.categorias (nome) values ('EXTREMIDADE FLANGE BOLSA') on conflict (nome) do nothing;
insert into public.categorias (nome) values ('EXTREMIDADE FLANGE PONTA') on conflict (nome) do nothing;
insert into public.categorias (nome) values ('EXTREMIDADE FLANGE PONTA C/ ABA DE VEDAÇÃO') on conflict (nome) do nothing;
insert into public.categorias (nome) values ('HIDROMETRO MULTI JATO') on conflict (nome) do nothing;
insert into public.categorias (nome) values ('HIDROMETRO WH COMPLETO C/CONEXÃO') on conflict (nome) do nothing;
insert into public.categorias (nome) values ('JUNTA MECÂNICA') on conflict (nome) do nothing;
insert into public.categorias (nome) values ('KIT FLANGE') on conflict (nome) do nothing;
insert into public.categorias (nome) values ('TOCO') on conflict (nome) do nothing;
insert into public.categorias (nome) values ('TÊ FF') on conflict (nome) do nothing;
insert into public.categorias (nome) values ('TÊ JGS') on conflict (nome) do nothing;
insert into public.categorias (nome) values ('TÊ JGSF') on conflict (nome) do nothing;
create temp table novos (codigo text, descricao text, categoria text, dn int, apelidos text[], saldos jsonb) on commit drop;
insert into novos values
('HIDROME-0413','HIDROMETRO WH 6" COMPLETO C/CONEXÃO','HIDROMETRO WH COMPLETO C/CONEXÃO',null,array['HIDROMETRO::HIDROMETRO WH 6"COMPLETO C/CONEXAO']::text[],'{"SEM MARCA": 1}'::jsonb),
('HIDROME-0414','HIDROMETRO MULTI JATO 1" 7M³','HIDROMETRO MULTI JATO',null,array['HIDROMETRO::HIDROMETRO MULTI JATO 1" 7M']::text[],'{"SEM MARCA": 3}'::jsonb),
('HIDROME-0415','HIDROMETRO MULTI JATO 2" 30M³','HIDROMETRO MULTI JATO',null,array['HIDROMETRO::HIDROMETRO MULTI JATO 2" 30 M']::text[],'{"SEM MARCA": 2}'::jsonb),
('KITFLAN-0416','KIT FLANGE 4" MARCA WV','KIT FLANGE',null,array['KIT FLANGE::KIT FLANGE 4"MARCA WV']::text[],'{"SEM MARCA": 2}'::jsonb),
('KITFLAN-0417','FLANGE 6" (SÓ A FLANGE)','KIT FLANGE',null,array['KIT FLANGE::FLANGE 6"( SO A FLANGE)']::text[],'{"SEM MARCA": 2}'::jsonb),
('ANELDEJ-0418','ANEL DE JUNTA MECANICA DN 150','ANEL DE JUNTA MECANICA',150,array['ANEL DE JUNTA MECANICA::ANEL DE JUNTA MECANICA DN 150']::text[],'{"SEM MARCA": 146}'::jsonb),
('ANELJGS-0419','ANEL JGS DN 50','ANEL JGS',50,array['ANEL JGS::ANEL JGS DN 50']::text[],'{"SEM MARCA": 22}'::jsonb),
('ANELJGS-0420','ANEL JGS DN 80','ANEL JGS',80,array['ANEL JGS::ANEL JGS DN 80']::text[],'{"SEM MARCA": 651}'::jsonb),
('ANELJGS-0421','ANEL JGS DN 100','ANEL JGS',100,array['ANEL JGS::ANEL JGS DN 100']::text[],'{"SEM MARCA": 325}'::jsonb),
('ANELJGS-0422','ANEL JGS DN 150','ANEL JGS',150,array['ANEL JGS::ANEL JGS DN 150']::text[],'{"SEM MARCA": 110}'::jsonb),
('ANELJGS-0423','ANEL JGS DN 200','ANEL JGS',200,array['ANEL JGS::ANEL JGS DN 200']::text[],'{"SEM MARCA": 186}'::jsonb),
('ANELJGS-0424','ANEL JGS DN 250','ANEL JGS',250,array['ANEL JGS::ANEL JGS DN 250']::text[],'{"SEM MARCA": 105}'::jsonb),
('ANELJGS-0425','ANEL JGS DN 300','ANEL JGS',300,array['ANEL JGS::ANEL JGS DN 300']::text[],'{"SEM MARCA": 75}'::jsonb),
('ANELJGS-0426','ANEL JGS DN 350','ANEL JGS',350,array['ANEL JGS::ANEL JGS DN 350']::text[],'{"SEM MARCA": 128}'::jsonb),
('ANELJGS-0427','ANEL JGS DN 400','ANEL JGS',400,array['ANEL JGS::ANEL JGS DN 400']::text[],'{"SEM MARCA": 105}'::jsonb),
('ANELJGS-0428','ANEL JGS DN 500','ANEL JGS',500,array['ANEL JGS::ANEL JGS DN 500']::text[],'{"SEM MARCA": 63}'::jsonb),
('ANELJGS-0429','ANEL JGS DN 600','ANEL JGS',600,array['ANEL JGS::ANEL JGS DN 600']::text[],'{"SEM MARCA": 30}'::jsonb),
('ANELJGS-0430','ANEL JGS DN 700','ANEL JGS',700,array['ANEL JGS::ANEL JGS DN 700']::text[],'{"SEM MARCA": 3}'::jsonb),
('TEFF-0431','TÊ FF DN 50 X 50','TÊ FF',50,array['T FF::T FF DN 50X50']::text[],'{"INAPI": 3}'::jsonb),
('TEFF-0432','TÊ FF DN 80 X 80','TÊ FF',80,array['T FF::T FF DN 80X80']::text[],'{"PAM": 102}'::jsonb),
('TEFF-0433','TÊ FF DN 100 X 80','TÊ FF',100,array['T FF::TFF DN 100X80']::text[],'{"PAM": 3}'::jsonb),
('TEFF-0434','TÊ FF DN 100 X 100','TÊ FF',100,array['T FF::T FF DN 100X100']::text[],'{"PAM": 155}'::jsonb),
('TEFF-0435','TÊ FF DN 150 X 50','TÊ FF',150,array['T FF::T FF DN 150 X 50']::text[],'{"PAM": 24}'::jsonb),
('TEFF-0436','TÊ FF DN 150 X 80','TÊ FF',150,array['T FF::T FF DN 150X80']::text[],'{"PAM": 6}'::jsonb),
('TEFF-0437','TÊ FF DN 150 X 100','TÊ FF',150,array['T FF::T FFDN 150X100']::text[],'{"PAM": 8}'::jsonb),
('TEFF-0438','TÊ FF DN 150 X 150','TÊ FF',150,array['T FF::T FF DN 150X150']::text[],'{"PAM": 103}'::jsonb),
('TEFF-0439','TÊ FF DN 200 X 50','TÊ FF',200,array['T FF::T FF DN 200X50']::text[],'{"PAM": 16}'::jsonb),
('TEFF-0440','TÊ FF DN 200 X 100','TÊ FF',200,array['T FF::T FF DN 200X100']::text[],'{"PAM": 3}'::jsonb),
('TEFF-0441','TÊ FF DN 200 X 150','TÊ FF',200,array['T FF::T FF DN 200X150']::text[],'{"PAM": 10}'::jsonb),
('TEFF-0442','TÊ FF DN 200 X 200','TÊ FF',200,array['T FF::T FF DN 200X200']::text[],'{"PAM": 41}'::jsonb),
('TEFF-0443','TÊ FF DN 250 X 50','TÊ FF',250,array['T FF::T FF DN 250X50']::text[],'{"PAM": 2}'::jsonb),
('TEFF-0444','TÊ FF DN 250 X 100','TÊ FF',250,array['T FF::T FF DN 250X100']::text[],'{"PAM": 5}'::jsonb),
('TEFF-0445','TÊ FF DN 250 X 150','TÊ FF',250,array['T FF::T FF DN 250X150']::text[],'{"PAM": 4}'::jsonb),
('TEFF-0446','TÊ FF DN 250 X 200','TÊ FF',250,array['T FF::T FF DN 250X200']::text[],'{"PAM": 4}'::jsonb),
('TEFF-0447','TÊ FF DN 250 X 250','TÊ FF',250,array['T FF::T FF DN 250X250']::text[],'{"PAM": 23}'::jsonb),
('TEFF-0448','TÊ FF DN 300 X 300','TÊ FF',300,array['T FF::T FF DN 300X300']::text[],'{"PAM": 28}'::jsonb),
('TEFF-0449','TÊ FF DN 350 X 350','TÊ FF',350,array['T FF::T FF DN 350 X 350']::text[],'{}'::jsonb),
('TEFF-0450','TÊ FF DN 400 X 200','TÊ FF',400,array['T FF::T FF 400X200']::text[],'{"ANGOLINI": 1}'::jsonb),
('TEFF-0451','TÊ FF DN 400 X 400','TÊ FF',400,array['T FF::T FF DN 400 X 400']::text[],'{"INAPI": 1}'::jsonb),
('TEFF-0452','TÊ FF DN 500 X 500','TÊ FF',500,array['T FF::T FF DN 500 X 500']::text[],'{"ANGOLINI": 1}'::jsonb),
('TEJGS-0453','TÊ JGS DN 80 X 80','TÊ JGS',80,array['T JGS::T JGS DN 80 X 80']::text[],'{"SEM MARCA": 17}'::jsonb),
('TEJGS-0454','TÊ JGS DN 100 X 100','TÊ JGS',100,array['T JGS::T JGS DN 100X100']::text[],'{"SEM MARCA": 33}'::jsonb),
('TEJGS-0455','TÊ JGS DN 150 X 150','TÊ JGS',150,array['T JGS::T JGS DN 150 X 150']::text[],'{"SEM MARCA": 40}'::jsonb),
('TEJGS-0456','TÊ JGS DN 200 X 200','TÊ JGS',200,array['T JGS::T JGS DN 200 X 200']::text[],'{"SEM MARCA": 19}'::jsonb),
('TEJGS-0457','TÊ JGS DN 250 X 250','TÊ JGS',250,array['T JGS::T JGS DN 250 X 250']::text[],'{"SEM MARCA": 12}'::jsonb),
('TEJGS-0458','TÊ JGS DN 300 X 300','TÊ JGS',300,array['T JGS::T JGS DN 300 X 300']::text[],'{}'::jsonb),
('TEJGS-0459','TÊ JGS DN 350 X 350','TÊ JGS',350,array['T JGS::T JGS DN 350 X 350']::text[],'{}'::jsonb),
('TEJGS-0460','TÊ JGS DN 400 X 400','TÊ JGS',400,array['T JGS::T JGS DN 400 X 400']::text[],'{}'::jsonb),
('TEJGS-0461','TÊ JGS DN 500 X 500','TÊ JGS',500,array['T JGS::T JGS DN 500 X 500']::text[],'{}'::jsonb),
('TEJGS-0462','TÊ JGS DN 600 X 600','TÊ JGS',600,array['T JGS::T JGS DN 600 X 600']::text[],'{}'::jsonb),
('TEJGS-0463','TÊ JGS DN 700 X 700','TÊ JGS',700,array['T JGS::T JGS DN 700 X 700']::text[],'{}'::jsonb),
('TEJGS-0464','TÊ JGS DN 100 X 80','TÊ JGS',100,array['T JGS::T JGS REDUCAO DN 100 X 80']::text[],'{"SEM MARCA": 17}'::jsonb),
('TEJGS-0465','TÊ JGS DN 150 X 75','TÊ JGS',150,array['T JGS::T JGS REDUCAO DN 150 X 75']::text[],'{"SEM MARCA": 1}'::jsonb),
('TEJGS-0466','TÊ JGS DN 150 X 80','TÊ JGS',150,array['T JGS::T JGS REDUCAO DN 150 X 80']::text[],'{"SEM MARCA": 21}'::jsonb),
('TEJGS-0467','TÊ JGS DN 150 X 100','TÊ JGS',150,array['T JGS::T JGS REDUCAO DN 150 X 100']::text[],'{"SEM MARCA": 20}'::jsonb),
('TEJGS-0468','TÊ JGS DN 200 X 50','TÊ JGS',200,array['T JGS::T JGS REDUCAO DN 200 X 50']::text[],'{"SEM MARCA": 8}'::jsonb),
('TEJGS-0469','TÊ JGS DN 200 X 80','TÊ JGS',200,array['T JGS::T JGS REDUCAO DN 200 X 80']::text[],'{"SEM MARCA": 8}'::jsonb),
('TEJGS-0470','TÊ JGS DN 200 X 100','TÊ JGS',200,array['T JGS::T JGS REDUCAO DN 200 X 100']::text[],'{"SEM MARCA": 9}'::jsonb),
('TEJGS-0471','TÊ JGS DN 200 X 150','TÊ JGS',200,array['T JGS::T JGS REDUCAO DN 200 X 150']::text[],'{"SEM MARCA": 13}'::jsonb),
('TEJGS-0472','TÊ JGS DN 250 X 50','TÊ JGS',250,array['T JGS::T JGS REDUCAO DN 250 X 50']::text[],'{"SEM MARCA": 2}'::jsonb),
('TEJGS-0473','TÊ JGS DN 250 X 100','TÊ JGS',250,array['T JGS::T JGS REDUCAO DN 250 X 100']::text[],'{"SEM MARCA": 1}'::jsonb),
('TEJGS-0474','TÊ JGS DN 300 X 80','TÊ JGS',300,array['T JGS::T JGS REDUCAO DN 300 X 80']::text[],'{"SEM MARCA": 9}'::jsonb),
('TEJGS-0475','TÊ JGS DN 300 X 100','TÊ JGS',300,array['T JGS::T JGS REDUCAO DN 300 X 100']::text[],'{"SEM MARCA": 6}'::jsonb),
('TEJGS-0476','TÊ JGS DN 300 X 150','TÊ JGS',300,array['T JGS::T JGS REDUCAO DN 300 X 150']::text[],'{"SEM MARCA": 5}'::jsonb),
('TEJGS-0477','TÊ JGS DN 300 X 200','TÊ JGS',300,array['T JGS::T JGS REDUCAO DN 300 X 200']::text[],'{"SEM MARCA": 2}'::jsonb),
('TEJGS-0478','TÊ JGS DN 300 X 250','TÊ JGS',300,array['T JGS::T JGS REDUCAO DN 300 X 250']::text[],'{"SEM MARCA": 3}'::jsonb),
('TEJGS-0479','TÊ JGS DN 600 X 200','TÊ JGS',600,array['T JGS::T JGS REDUCAO DN 600 X 200']::text[],'{"SEM MARCA": 1}'::jsonb),
('TEJGSF-0480','TÊ JGSF DN 80 X 80','TÊ JGSF',80,array['T JGSF::T JGS F DN 80']::text[],'{"SEM MARCA": 4}'::jsonb),
('TEJGSF-0481','TÊ JGSF DN 100 X 100','TÊ JGSF',100,array['T JGSF::T JGS F DN 100']::text[],'{"SEM MARCA": 7}'::jsonb),
('TEJGSF-0482','TÊ JGSF DN 150 X 150','TÊ JGSF',150,array['T JGSF::T JGS F DN 150']::text[],'{"SEM MARCA": 2}'::jsonb),
('TEJGSF-0483','TÊ JGSF DN 200 X 200','TÊ JGSF',200,array['T JGSF::T JGS F DN 200']::text[],'{"SEM MARCA": 10}'::jsonb),
('TEJGSF-0484','TÊ JGSF DN 250 X 250','TÊ JGSF',250,array['T JGSF::T JGS F DN 250']::text[],'{"SEM MARCA": 1}'::jsonb),
('TEJGSF-0485','TÊ JGSF DN 300 X 300','TÊ JGSF',300,array['T JGSF::T JGS F DN 300']::text[],'{}'::jsonb),
('TEJGSF-0486','TÊ JGSF DN 350 X 350','TÊ JGSF',350,array['T JGSF::T JGS F DN 350']::text[],'{}'::jsonb),
('TEJGSF-0487','TÊ JGSF DN 400 X 400','TÊ JGSF',400,array['T JGSF::T JGS F DN 400']::text[],'{}'::jsonb),
('TEJGSF-0488','TÊ JGSF DN 500 X 500','TÊ JGSF',500,array['T JGSF::T JGS F DN 500']::text[],'{}'::jsonb),
('TEJGSF-0489','TÊ JGSF DN 100 X 80','TÊ JGSF',100,array['T JGSF::T JGS F REDUCAO DN 100 X 80']::text[],'{"SEM MARCA": 1}'::jsonb),
('TEJGSF-0490','TÊ JGSF DN 150 X 50','TÊ JGSF',150,array['T JGSF::T JGS F REDUCAO DN 150 X 50']::text[],'{"SEM MARCA": 18}'::jsonb),
('TEJGSF-0491','TÊ JGSF DN 150 X 80','TÊ JGSF',150,array['T JGSF::T JGS F REDUCAO DN 150 X 80']::text[],'{"SEM MARCA": 2}'::jsonb),
('TEJGSF-0492','TÊ JGSF DN 200 X 50','TÊ JGSF',200,array['T JGSF::T JGS F REDUCAO DN 200 X 50']::text[],'{"SEM MARCA": 6}'::jsonb),
('TEJGSF-0493','TÊ JGSF DN 200 X 80','TÊ JGSF',200,array['T JGSF::T JGS F REDUCAO DN 200 X 80']::text[],'{"SEM MARCA": 1}'::jsonb),
('TEJGSF-0494','TÊ JGSF DN 200 X 100','TÊ JGSF',200,array['T JGSF::T JGS F REDUCAO DN 200 X 100']::text[],'{"SEM MARCA": 5}'::jsonb),
('TEJGSF-0495','TÊ JGSF DN 200 X 150','TÊ JGSF',200,array['T JGSF::T JGS F REDUCAO DN 200 X 150']::text[],'{"SEM MARCA": 10}'::jsonb),
('TEJGSF-0496','TÊ JGSF DN 250 X 100','TÊ JGSF',250,array['T JGSF::T JGS F REDUCAO DN 250 X 100']::text[],'{"SEM MARCA": 3}'::jsonb),
('TEJGSF-0497','TÊ JGSF DN 300 X 80','TÊ JGSF',300,array['T JGSF::T JGS F REDUCAO DN 300 X 80']::text[],'{"SEM MARCA": 7}'::jsonb),
('TEJGSF-0498','TÊ JGSF DN 300 X 100','TÊ JGSF',300,array['T JGSF::T JGS F REDUCAO DN 300 X 100']::text[],'{"SEM MARCA": 4}'::jsonb),
('TEJGSF-0499','TÊ JGSF DN 300 X 150','TÊ JGSF',300,array['T JGSF::T JGS F REDUCAO DN 300 X 150']::text[],'{"SEM MARCA": 1}'::jsonb),
('TOCO-0500','TOCO DN 50 L=250 MM','TOCO',50,array['TOCO::TOCO DM 50 X MM 250']::text[],'{"SEM MARCA": 9}'::jsonb),
('TOCO-0501','TOCO DN 80 L=250 MM','TOCO',80,array['TOCO::TOCO DM 80 X MM 250']::text[],'{"SEM MARCA": 8}'::jsonb),
('TOCO-0502','TOCO DN 80 L=500 MM','TOCO',80,array['TOCO::TOCO DM 80 X MM 500']::text[],'{"SEM MARCA": 10}'::jsonb),
('TOCO-0503','TOCO DN 100 L=500 MM','TOCO',100,array['TOCO::TOCO DM 100 XMM 500']::text[],'{"SEM MARCA": 7}'::jsonb),
('TOCO-0504','TOCO DN 300 L=500 MM','TOCO',300,array['TOCO::TOCO DM 300 X MM 500']::text[],'{"SEM MARCA": 3}'::jsonb),
('TOCO-0505','TOCO DN 150 L=250 MM','TOCO',150,array['TOCO::TOCO DM 150 X MM 250']::text[],'{"SEM MARCA": 13}'::jsonb),
('TOCO-0506','TOCO DN 100 L=250 MM','TOCO',100,array['TOCO::TOCO DM 100 X MM 250']::text[],'{"SEM MARCA": 18}'::jsonb),
('TOCO-0507','TOCO DN 250 L=500 MM','TOCO',250,array['TOCO::TOCO DM 250 X MM 500']::text[],'{"SEM MARCA": 2}'::jsonb),
('TOCO-0508','TOCO DN 150 L=500 MM','TOCO',150,array['TOCO::TOCO DM 150 X MM 500']::text[],'{"SEM MARCA": 22}'::jsonb),
('TOCO-0509','TOCO DN 200 L=500 MM','TOCO',200,array['TOCO::TOCO DM 200 X MM 500']::text[],'{"SEM MARCA": 13}'::jsonb),
('TOCO-0510','TOCO DN 250 L=250 MM','TOCO',250,array['TOCO::TOCO DM 250 X MM 250']::text[],'{"SEM MARCA": 2}'::jsonb),
('TOCO-0511','TOCO DN 200 L=250 MM','TOCO',200,array['TOCO::TOCO DM 200 XMM 250']::text[],'{"SEM MARCA": 10}'::jsonb),
('TOCO-0512','TOCO DN 300 L=250 MM','TOCO',300,array['TOCO::TOCO DM 300 XMM 250']::text[],'{"SEM MARCA": 5}'::jsonb),
('EXTREMI-0513','EXTREMIDADE FLANGE PONTA DN 80','EXTREMIDADE FLANGE PONTA',80,array['EXTREMIDADE FLANGE PONTA::EXTREIDADE FLANGE PONTA DN 80']::text[],'{"SEM MARCA": 13}'::jsonb),
('EXTREMI-0514','EXTREMIDADE FLANGE PONTA DN 100','EXTREMIDADE FLANGE PONTA',100,array['EXTREMIDADE FLANGE PONTA::EXTREIDADE FLANGE PONTA DN 100']::text[],'{"SEM MARCA": 17}'::jsonb),
('EXTREMI-0515','EXTREMIDADE FLANGE PONTA DN 150','EXTREMIDADE FLANGE PONTA',150,array['EXTREMIDADE FLANGE PONTA::EXTREIDADE FLANGE PONTA DN 150']::text[],'{"SEM MARCA": 9}'::jsonb),
('EXTREMI-0516','EXTREMIDADE FLANGE PONTA DN 200','EXTREMIDADE FLANGE PONTA',200,array['EXTREMIDADE FLANGE PONTA::EXTREIDADE FLANGE PONTA DN 200']::text[],'{"SEM MARCA": 7}'::jsonb),
('EXTREMI-0517','EXTREMIDADE FLANGE PONTA DN 250','EXTREMIDADE FLANGE PONTA',250,array['EXTREMIDADE FLANGE PONTA::EXTREIDADE FLANGE PONTA DN 250']::text[],'{}'::jsonb),
('EXTREMI-0518','EXTREMIDADE FLANGE PONTA DN 300','EXTREMIDADE FLANGE PONTA',300,array['EXTREMIDADE FLANGE PONTA::EXTREIDADE FLANGE PONTA DN 300']::text[],'{"SEM MARCA": 2}'::jsonb),
('EXTREMI-0519','EXTREMIDADE FLANGE PONTA C/ ABA DE VEDAÇÃO DN 100','EXTREMIDADE FLANGE PONTA C/ ABA DE VEDAÇÃO',100,array['EXTREMIDADE C ABA DE VEDACAO::EXTREIDADE FLANGE PONTA C/ ABA DE VEDACAO DN 100']::text[],'{"SEM MARCA": 4}'::jsonb),
('EXTREMI-0520','EXTREMIDADE FLANGE BOLSA DN 50','EXTREMIDADE FLANGE BOLSA',50,array['EXTREMIDADE FLANGE BOLSA::EXTREIDADE FLANGE BOLSA DN 50']::text[],'{"SEM MARCA": 1}'::jsonb),
('EXTREMI-0521','EXTREMIDADE FLANGE BOLSA DN 80','EXTREMIDADE FLANGE BOLSA',80,array['EXTREMIDADE FLANGE BOLSA::EXTREIDADE FLANGE BOLSA DN 80']::text[],'{"SEM MARCA": 6}'::jsonb),
('EXTREMI-0522','EXTREMIDADE FLANGE BOLSA DN 100','EXTREMIDADE FLANGE BOLSA',100,array['EXTREMIDADE FLANGE BOLSA::EXTREIDADE FLANGE BOLSA DN 100']::text[],'{"SEM MARCA": 12}'::jsonb),
('EXTREMI-0523','EXTREMIDADE FLANGE BOLSA DN 150','EXTREMIDADE FLANGE BOLSA',150,array['EXTREMIDADE FLANGE BOLSA::EXTREIDADE FLANGE BOLSA DN 150']::text[],'{"SEM MARCA": 15}'::jsonb),
('EXTREMI-0524','EXTREMIDADE FLANGE BOLSA DN 200','EXTREMIDADE FLANGE BOLSA',200,array['EXTREMIDADE FLANGE BOLSA::EXTREIDADE FLANGE BOLSA DN 200']::text[],'{"SEM MARCA": 17}'::jsonb),
('EXTREMI-0525','EXTREMIDADE FLANGE BOLSA DN 250','EXTREMIDADE FLANGE BOLSA',250,array['EXTREMIDADE FLANGE BOLSA::EXTREIDADE FLANGE BOLSA DN 250']::text[],'{"SEM MARCA": 3}'::jsonb),
('EXTREMI-0526','EXTREMIDADE FLANGE BOLSA DN 300','EXTREMIDADE FLANGE BOLSA',300,array['EXTREMIDADE FLANGE BOLSA::EXTREIDADE FLANGE BOLSA DN 300']::text[],'{"SEM MARCA": 5}'::jsonb),
('EXTREMI-0527','EXTREMIDADE FLANGE BOLSA DN 400','EXTREMIDADE FLANGE BOLSA',400,array['EXTREMIDADE FLANGE BOLSA::EXTREIDADE FLANGE BOLSA DN 400']::text[],'{"SEM MARCA": 2}'::jsonb),
('JUNTAME-0528','JUNTA MECÂNICA DN 50','JUNTA MECÂNICA',50,array['JUNTA MECANICA::JUNTA MENCANICA DN 50']::text[],'{"VOLT": 32}'::jsonb),
('JUNTAME-0529','JUNTA MECÂNICA DN 75','JUNTA MECÂNICA',75,array['JUNTA MECANICA::JUNTA MENCANICA DN 75']::text[],'{"VOLT": 32}'::jsonb),
('JUNTAME-0530','JUNTA MECÂNICA DN 80','JUNTA MECÂNICA',80,array['JUNTA MECANICA::JUNTA MENCANICA DN 80']::text[],'{}'::jsonb),
('JUNTAME-0531','JUNTA MECÂNICA DN 100','JUNTA MECÂNICA',100,array['JUNTA MECANICA::JUNTA MENCANICA DN 100']::text[],'{"PAM": 10, "VOLT": 36}'::jsonb),
('JUNTAME-0532','JUNTA MECÂNICA DN 150','JUNTA MECÂNICA',150,array['JUNTA MECANICA::JUNTA MENCANICA DN 150']::text[],'{"PAM": 16, "VOLT": 26}'::jsonb),
('JUNTAME-0533','JUNTA MECÂNICA DN 200','JUNTA MECÂNICA',200,array['JUNTA MECANICA::JUNTA MENCANICA DN 200']::text[],'{"PAM": 9, "VOLT": 36}'::jsonb),
('JUNTAME-0534','JUNTA MECÂNICA DN 250','JUNTA MECÂNICA',250,array['JUNTA MECANICA::JUNTA MENCANICA DN 250']::text[],'{"VOLT": 1}'::jsonb),
('JUNTAME-0535','JUNTA MECÂNICA DN 300','JUNTA MECÂNICA',300,array['JUNTA MECANICA::JUNTA MENCANICA DN 300']::text[],'{"VOLT": 4}'::jsonb),
('JUNTAME-0536','JUNTA MECÂNICA DN 350','JUNTA MECÂNICA',350,array['JUNTA MECANICA::JUNTA MENCANICA DN 350']::text[],'{"INAPI": 3}'::jsonb),
('JUNTAME-0537','JUNTA MECÂNICA DN 400','JUNTA MECÂNICA',400,array['JUNTA MECANICA::JUNTA MENCANICA DN 400']::text[],'{}'::jsonb),
('JUNTAME-0538','JUNTA MECÂNICA DN 450','JUNTA MECÂNICA',450,array['JUNTA MECANICA::JUNTA MENCANICA DN 450']::text[],'{}'::jsonb),
('JUNTAME-0539','JUNTA MECÂNICA DN 500','JUNTA MECÂNICA',500,array['JUNTA MECANICA::JUNTA MENCANICA DN 500']::text[],'{}'::jsonb),
('JUNTAME-0540','JUNTA MECÂNICA DN 600','JUNTA MECÂNICA',600,array['JUNTA MECANICA::JUNTA MENCANICA DN 600']::text[],'{}'::jsonb),
('JUNTAME-0541','JUNTA MECÂNICA DN 700','JUNTA MECÂNICA',700,array['JUNTA MECANICA::JUNTA MENCANICA DN 700']::text[],'{}'::jsonb),
('JUNTAME-0542','JUNTA MECÂNICA DN 800','JUNTA MECÂNICA',800,array['JUNTA MECANICA::JUNTA MENCANICA DN 800']::text[],'{"SEM MARCA": 3}'::jsonb);
insert into public.produtos (codigo, descricao, unidade, categoria_id, dn, medida, apelidos)
select n.codigo, n.descricao, 'UN', c.id, n.dn, case when n.dn is not null then 'DN '||n.dn end, n.apelidos
from novos n join public.categorias c on c.nome = n.categoria;
insert into public.movimentos (produto_id, marca_id, tipo, quantidade, motivo, usuario_id)
select p.id, m.id, 'INICIAL', (e.value)::numeric, 'Cadastro inicial: planilha CONTROLE DE ESTOQUE GERAL (Leandro), 13/11/2026', auth.uid()
from novos n join public.produtos p on p.codigo = n.codigo
cross join lateral jsonb_each_text(n.saldos) e join public.marcas m on m.nome = e.key
where (e.value)::numeric > 0;
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['JDTA::JDTA DN 50']::text[]))) where id = 'bc941958-b008-46d7-832a-ae574887951d';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['JDTA::JDTA DN 80']::text[]))) where id = '0362f095-29e6-47d7-82d4-d786eb7a2246';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['JDTA::JDTA DN 100']::text[]))) where id = 'ce386469-0aae-48f0-970b-79c83fea87ea';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['JDTA::JDTA DN 150']::text[]))) where id = 'ca548829-a95c-4fa7-81fb-737b48431807';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['JDTA::JDTA DN 200']::text[]))) where id = '53d297ae-caf6-45ba-9630-bb79cb200f2d';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['JDTA::JDTA DN 250']::text[]))) where id = 'e97635ee-562b-4abb-bd1b-d9bc3cb9f90b';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['JDTA::JDTA DN 300']::text[]))) where id = 'bc0fd3f3-6f01-4d56-a07f-76496efa0bea';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['JDTA::JDTA DN 400']::text[]))) where id = '257b23c5-9d87-4b35-862b-d3ae0d0f546e';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['JDTA::JDTA DN 500']::text[]))) where id = 'b739f911-7040-4729-ab49-9bcf8b77971a';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['JDTA::JDTA DN 600']::text[]))) where id = '2293e7ab-2ca4-4fca-9f98-a9e57e33c8b4';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['ULTRALINK::ULTRALINK "75/125"']::text[]))) where id = '089968de-4baf-4f5f-a2b3-f1671157a264';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['ULTRA PEAD::ULTRA PEAD - DN 150']::text[]))) where id = '588a315a-8f1f-4699-a5dc-f4f3cb1facca';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VALVULA VRPUS::VALVULA VRPUS DN 50']::text[]))) where id = 'fbb51772-32bb-4bbd-bedb-c244eabeccc5';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VALVULA VRPUS::VALVULA VRPUS DN 80']::text[]))) where id = '96bca179-d2b6-40fc-835c-6d8dd6407e98';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VALVULA VRPUS::VALVULA VRPUS DN 100']::text[]))) where id = 'db0144b9-30db-416a-8496-6fe4393fd0bd';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VALVULA VRPUS::VALVULA VRPUS DN 150']::text[]))) where id = '6ba1cfcf-953b-4ddc-acb2-2cde8b082c15';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VALVULA VRPUS::VALVULA VRPUS DN 200']::text[]))) where id = '693aba4c-fba5-4163-af1f-6188793c6198';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VALVULA VRPUS::VALVULA VRPUS DN 250']::text[]))) where id = 'e163ee70-161a-4182-b3af-6bc061cb6d44';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VALVULA VRPUS::VALVULA VRPUS DN 300']::text[]))) where id = 'f5bb2387-4c6b-45d2-87ce-119dee8f2075';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VALVULA R23 GTW::VALVULA R23 GTW - DN 50']::text[]))) where id = 'b21af3ae-46e0-4b19-98f3-c5f5e81df259';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VALVULA R23 GTW::VALVULA R23 GTW - DN 80']::text[]))) where id = '1c436b6c-a186-452b-9fda-7afaaa13f247';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VALVULA R23 GTW::VALVULA R23 GTW -DN 100']::text[]))) where id = '918d7335-6a15-488e-8e4d-93514c609a82';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VALVULA R23 GTW::VALVULA R23 GTW - DN 150']::text[]))) where id = '4d3cb0e5-a9de-41d1-b598-9b35fd9719d0';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VALVULA R23 GTW::VALVULA R23 GTW- DN 200']::text[]))) where id = 'b753f0ed-74d3-405f-8967-2d93f0f29af8';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VALVULA R23 GTW::VALVULA R23 GTW - DN 250']::text[]))) where id = 'fc128eef-bf24-48ab-a5a8-cf2891d9006a';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VALVULA R23 GTW::VALVULA R23 GTW - DN 300']::text[]))) where id = 'a5de02cd-6a5a-4df3-9bc3-4238ae1b34d0';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VALVULA R23 GTW::VALVULA R23 GTW- DN 350']::text[]))) where id = 'f570745f-a4f3-4f18-b83c-7049956d39a9';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VALVULA R23 GTW::VALVULA R23 GTW - DN 400']::text[]))) where id = 'fdfe23d1-b27d-4bf8-a80b-15dff5039918';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VALVULA R23 GTW::VALVULA R23 GTW - DN 500']::text[]))) where id = '52c09d98-e9df-47b8-a87c-36c161a0b2fa';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VALVULA R24 GTW::VALVULA R24 GTW - DN 50']::text[]))) where id = '2d41193e-fe95-4ceb-9066-e6280b1b92f6';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VALVULA R24 GTW::VALVULA R24 GTW - DN 75/85']::text[]))) where id = 'a30194fd-1076-4701-ac12-434b6752b011';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VALVULA R24 GTW::VALVULA R24 GTW - DN 100']::text[]))) where id = '005674d1-51a7-49e2-b63b-c308b102f43a';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VALVULA EURO 21::VALVULA EURO -DN 50']::text[]))) where id = '5f90559c-e17d-492b-9bd1-388f1f0267b3';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VALVULA EURO 21::VALVULA EURO -DN 150']::text[]))) where id = 'd3484498-afdc-4b5e-ac88-ffceba454ac4';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VALVULA EURO 23::VALVULA EURO -DN 50']::text[]))) where id = '0f98b8e4-6e67-4f7d-a997-8b5df7d78a50';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VALVULA EURO 23::VALVULA EURO -DN 80']::text[]))) where id = '27f57550-c969-4d30-8308-95cb14d707ed';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VALVULA EURO 23::VALVULA EURO -DN 100']::text[]))) where id = '70a825d8-55d5-4abb-b122-908cd56095d5';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VALVULA EURO 23::VALVULA EURO -DN 150']::text[]))) where id = '3fcac656-cea5-4968-83fc-88cf0dd82c4d';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VALVULA EURO 25::VALVULA EURO -DN 75']::text[]))) where id = 'ce221d53-d3ba-4740-b14e-556d3c7f9f1a';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VALVULA EURO 25::VALVULA EURO -DN 80']::text[]))) where id = '3f17dda3-bb6e-48d7-8c44-85b41d49409f';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VALVULA EURO 25::VALVULA EURO -DN 100']::text[]))) where id = '483794d0-9acc-4c39-94fd-e0801afbd94c';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VALVULA EURO 25::VALVULA EURO -DN150']::text[]))) where id = 'b3edd920-b6b4-49d5-8731-24348762b8ee';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VALVULA EURO 25::VALVULA EURO -DN 200']::text[]))) where id = '43c11705-abf9-4485-bcb2-c88cf999d88b';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VALVULA EURO 25::VALVULA EURO -DN 250']::text[]))) where id = 'd902506e-4fd4-44da-ba2c-9a01f51d64f8';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VALVULA EURO 25::VALVULA EURO -DN 300']::text[]))) where id = '230e504f-ede2-47f7-9284-5a4cc8a4c881';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VENTOSA VTF::VENTOSA VTF -DN 50']::text[]))) where id = '2ceb3364-7cc1-496a-8767-edc483483351';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VENTOSA VTF::VENTOSA VTF -DN 80']::text[]))) where id = '7277215a-23f3-45d0-81f9-2efdef6a60e1';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VENTOSA VTF::VENTOSA VTF -DN 100']::text[]))) where id = 'bac5130a-6f21-4b7e-85b2-fb96a952ae32';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VENTOSA VTF::VENTOSA VTF -DN 150']::text[]))) where id = '5fc3ef92-8e25-4bae-b443-3be2d1485417';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VTF EM Y::VTF EM Y - DN 50']::text[]))) where id = '46c207f6-7d8c-44fe-ba19-b8d87e06320f';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['FILTRO Y::FILTRO EM Y - DN 50']::text[]))) where id = 'ada1e34e-c12a-4616-b7d8-28b1c9e3a412';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['FILTRO Y::FILTRO EM Y - DN 80']::text[]))) where id = '22dcbfda-9492-44fc-a4e9-2d3a0a193831';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['FILTRO Y::FILTRO EM Y - DN 100']::text[]))) where id = '2dc63174-9d41-435d-8e11-7766b2d1f26a';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['FILTRO Y::FILTRO EM Y - DN 150']::text[]))) where id = 'a346f60b-9e8c-48bd-8ca4-f54da54fb00f';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['FLAP::FLAP - DN 100']::text[]))) where id = '3081178a-9676-484e-80c3-ac88c9c7b6f8';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VBW ALAVANCA::VBW. ALAVANCA - DN 50']::text[]))) where id = 'a923ffd3-2ab9-43fa-bff6-b973d21d6fe3';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VBW ALAVANCA::VBW. ALAVANCA - DN 80']::text[]))) where id = '95cf23f6-a3ec-44a7-a2fb-528d0aba5b68';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VBW ALAVANCA::VBW. ALAVANCA - DN 100']::text[]))) where id = '786b0096-0504-4223-83cf-53f00fa24f21';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VBW ALAVANCA::VBW. ALAVANCA - DN 150']::text[]))) where id = 'cac09b08-c79f-43fe-9fe7-29c72262cdb0';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VBW ALAVANCA::VBW. ALAVANCA - DN 200']::text[]))) where id = '9e137865-afec-4a24-a2ee-cecc59c1559e';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VBW. DUPLA PORTINHOLA::VBW.DP - DN 50']::text[]))) where id = 'eff9a0a2-126c-4dc8-ad81-787bb5579c6b';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VBW. DUPLA PORTINHOLA::VBW.DP - DN 80']::text[]))) where id = '757421ce-d777-46fe-8fc4-9f009ed6de35';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VBW. DUPLA PORTINHOLA::VBW.DP - DN 100']::text[]))) where id = '8bf26d4c-66a1-4e8b-ba63-f3e49f69c2d5';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VBW. DUPLA PORTINHOLA::VBW.DP - DN 150']::text[]))) where id = 'e3b3c947-dd7c-4fbe-8e19-b38fe2976210';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VBW. DUPLA PORTINHOLA::VBW.DP - DN 200']::text[]))) where id = 'de8c5171-fd2d-4823-966a-90ef18e08e53';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VBW. DUPLA PORTINHOLA::VBW.DP - DN 250']::text[]))) where id = 'c5ff102b-0dbe-4937-bfef-4ad4a2225764';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VBW. DUPLA PORTINHOLA::VBW.DP - DN 300']::text[]))) where id = 'c54a2451-cd59-4b41-9635-760aeb624464';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C90FF::CURVA C90 FF- DN 50']::text[]))) where id = 'c20478c5-05db-4507-9cec-f98d20fdc61c';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C90FF::CURVA C90 FF- DN 80']::text[]))) where id = '8098159a-5fba-4eb7-a4ab-467e6321850c';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C90FF::CURVA C90 FF- DN 100']::text[]))) where id = 'aff5849d-408a-4dda-8bc7-2cf42716f050';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C90FF::CURVA C90 FF- DN 150']::text[]))) where id = 'f557a516-97a7-427a-a13f-6366c24aa706';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C90FF::CURVA C90 FF- DN 200']::text[]))) where id = '4fdb987a-39d1-4336-88e8-c901711742c6';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C90FF::CURVA C90 FF- DN 250']::text[]))) where id = '908ed512-489c-49e4-b275-bf9aba61daef';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C90FF::CURVA C90 FF- DN 300']::text[]))) where id = '13be8be8-e9a6-4c45-99f3-1156574b951f';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C90FF::CURVA C90 FF- DN 350']::text[]))) where id = '491ab2cc-a638-4aad-8b50-902ca09609d4';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C90FF::CURVA C90 FF- DN 400']::text[]))) where id = 'b98152bd-42b6-4e34-be6f-4935b978fd12';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C90FF::CURVA C90 FF- DN 500']::text[]))) where id = '2af52ab9-b5d2-4336-9361-75382662caf8';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C90FF::CURVA C90 FF- DN 600']::text[]))) where id = '0f1330a9-18d2-405d-9c19-ab2d2306a5fc';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C45 FF::CURVA C45 FF- DN 80']::text[]))) where id = '691dbdb6-907e-409b-b15a-8b9fc6d5260a';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C45 FF::CURVA C45 FF- DN 100']::text[]))) where id = '53be814a-8b64-4880-b7ac-6af236c7d058';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C45 FF::CURVA C45 FF- DN 150']::text[]))) where id = '794040eb-de4a-4dc5-993b-622fae3f7ffd';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C45 FF::CURVA C45 FF- DN 200']::text[]))) where id = 'c5157a67-880a-43cf-8a55-e56257e7922f';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C45 FF::CURVA C45 FF- DN 250']::text[]))) where id = 'e1ca329c-83e6-4951-83b7-e213941264d6';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C45 FF::CURVA C45 FF- DN 300']::text[]))) where id = '5d4bbfea-4da5-4221-ba4e-c7755fe6e6ff';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C22 FF::CURVA C22 FF - DN 80']::text[]))) where id = '6b21ed58-52ea-4908-8ff4-d04da1f20cda';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C22 FF::CURVA C22 FF - DN 100']::text[]))) where id = 'baf939f3-f297-4166-a336-2897842d190e';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C22 FF::CURVA C22 FF - DN 150']::text[]))) where id = '466d9ab1-0ae0-4cba-93f7-ce67883188f3';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C22 FF::CURVA C22 FF - DN 200']::text[]))) where id = '44f14dde-0309-4bce-affd-baee6cf9ebc2';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C22 FF::CURVA C22 FF - DN 250']::text[]))) where id = '37904caa-39ef-49d2-a9db-37a8f00107ba';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C22 FF::CURVA C22 FF - DN 300']::text[]))) where id = '8b651acf-2f4c-41f5-8c52-e06336832748';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C11 FF::CURVA C11 FF -DN 80']::text[]))) where id = '390a64d1-a1ed-475c-a01e-b741d0c6a57d';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C11 FF::CURVA C11 FF- DN100']::text[]))) where id = 'f8a6911d-2a7a-403f-87be-7eb37262c25f';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C11 FF::CURVA C11 FF -DN 150']::text[]))) where id = '424a3f94-7e5d-476e-bfe7-b915008b3364';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C11 FF::CURVA C 11 FF - DN 200']::text[]))) where id = '1841d131-28f8-47fc-a742-4cde2be6b69a';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C11 FF::CURVA C 11 FF - DN 300']::text[]))) where id = 'd46d8450-88bb-45b8-9302-6323977a34a6';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C90 JGS::CURVA C90 JGS - DN 80']::text[]))) where id = 'cbfcc73f-2b46-4343-8bef-829bd5894d74';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C90 JGS::CURVA C90 JGS - DN 100']::text[]))) where id = 'de41c72f-3511-4a4d-9e0c-82b79e588cbe';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C90 JGS::CURVA C90 JGS - DN 150']::text[]))) where id = '740725a8-12a8-436b-b881-a3898833be75';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C90 JGS::CURVA C90 JGS - DN 200']::text[]))) where id = '14e404ae-1992-441f-8179-b4be9d9257a1';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C90 JGS::CURVA C90 JGS - DN 250']::text[]))) where id = '97f8cbe4-51ac-40e9-9c4e-9e29fad7187d';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C90 JGS::CURVA C90 JGS - DN 300']::text[]))) where id = '839ec38a-1df6-46d8-82ff-184d0caa0abd';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C90 JGS::CURVA C90 JGS - DN 350']::text[]))) where id = 'bd40662f-0027-4950-af2d-e81e4bad1885';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C90 JGS::CURVA C90 JGS - DN 400']::text[]))) where id = '9e229093-cb57-49f2-b08a-58ec5d92b773';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C45 JGS::CURVA C45 JGS - DN 80']::text[]))) where id = '7d24fa0b-3079-4554-8c78-59dc53569672';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C45 JGS::CURVA C45 JGS - DN 100']::text[]))) where id = '02b742e7-713b-4a0b-8371-dda0e4e2bcc8';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C45 JGS::CURVA C45 JGS - DN 150']::text[]))) where id = '9f31424d-d1af-4a1c-a139-045f32fdb653';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C45 JGS::CURVA C45 JGS - DN 200']::text[]))) where id = 'ac83031e-68e7-4a51-8aea-33dce7a7a8a8';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C45 JGS::CURVA C45 JGS - DN 250']::text[]))) where id = 'c34a282c-77af-46d0-b6ef-573d7161f4e6';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C45 JGS::CURVA C45 JGS - DN 300']::text[]))) where id = '459db83a-1ed3-4221-afbf-8fe7c770f9e7';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C45 JGS::CURVA C45 JGS - DN 500']::text[]))) where id = '77ea1e67-4465-41ce-a0a1-b3cf6846180c';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C22 JGS::CURVA C22 JGS- DN 80']::text[]))) where id = 'c8c441cf-46c6-4e41-8c03-72f238135443';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C22 JGS::CURVA C22 JGS- DN 100']::text[]))) where id = '333ac24c-dbbe-45ee-ba92-258e64670dd5';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C22 JGS::CURVA C22 JGS- DN 150']::text[]))) where id = '3983cf2e-0ac1-47d1-840d-803d6da7ed25';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C22 JGS::CURVA C22 JGS- DN 200']::text[]))) where id = 'de4609f7-6d93-4045-ac93-8cbd70cd07ad';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C22 JGS::CURVA C22 JGS- DN 250']::text[]))) where id = '544eee78-3ddb-4c11-bb78-eb6940e3d658';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C22 JGS::CURVA C22 JGS- DN 300']::text[]))) where id = '338f0f47-5252-493e-9ead-44b307865a2b';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C22 JGS::CURVA C22 JGS- DN 350']::text[]))) where id = '17fb3693-a426-405d-8f2c-027a76d2de93';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C22 JGS::CURVA C22 JGS- DN 400']::text[]))) where id = 'e4dbc2ea-4eb6-416c-9554-b71517842618';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C11 JGS::CURVA C 11 JGS - DN 80']::text[]))) where id = '8f23b874-002a-4dec-8825-14e6332df49d';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C11 JGS::CURVA C 11 JGS - DN 100']::text[]))) where id = '3c0d33da-b28f-4ab1-921a-ffec3c4cd9ae';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C11 JGS::CURVA C 11 JGS - DN 150']::text[]))) where id = '52da9d92-6ae9-4520-8299-637aab8fe03f';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C11 JGS::CURVA C 11 JGS - DN 200']::text[]))) where id = '9cbafb85-c3e6-4003-8b27-8a1e0b49667a';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C11 JGS::CURVA C 11 JGS - DN 250']::text[]))) where id = '31a30a53-b2b0-4a8f-98ab-1c7f6a2291a3';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C11 JGS::CURVA C 11 JGS - DN 300']::text[]))) where id = '8ac7c5ba-fd70-43b5-986f-36d68a5ffb3d';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C11 JGS::CURVA C 11 JGS - DN 350']::text[]))) where id = 'a6a1cbf0-fc82-4cf5-88c5-29b1e2e46d55';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C11 JGS::CURVA C 11 JGS - DN 400']::text[]))) where id = '265b95fe-bb34-4584-8664-f9820077ab96';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA C11 JGS::CURVA C 11 JGS - DN 500']::text[]))) where id = '70dcdf92-58f5-446a-acf9-2e4f43d724e2';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA PE FF::CURVA C/ P FF -DN 100']::text[]))) where id = 'c771cf14-2267-4f4f-8ef9-3925078fed92';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA PE FF::CURVA C/ P FF -DN 150']::text[]))) where id = '57223586-f4d7-4151-9eb5-e972b96c6159';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA PE FF::CURVA C/ P FF -DN 200']::text[]))) where id = '0cc9e670-850a-4b7c-98b8-7161174e1212';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA PE FF::CURVA C/ P FF -DN 250']::text[]))) where id = '581400f7-102c-4d03-8de8-fa00f9b2808d';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['CURVA PE FF::CURVA C/ P FF -DN 300']::text[]))) where id = '7908ce66-199a-47cd-af2e-87986e6cabee';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['PARF. SEXT. GAL A FOG::PARFUSO SEXTAVADO ACO GALVANIZADO A FOGO 16/80']::text[]))) where id = 'c5d8a046-b704-4a6b-8f2d-7973685a9bfc';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['PARF. SEXT. GAL A FOG::PARFUSO SEXTAVADO ACO GALVANIZADO A FOGO 20/90']::text[]))) where id = 'c01af7fb-7a05-4114-a0ae-0461fc437e3e';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['PARF. SEXT. GAL A FOG::PARFUSO SEXTAVADO ACO GALVANIZADO A FOGO 20/100']::text[]))) where id = '871df077-4f27-4340-8978-9885bc9c48c6';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['PARF. SEXT. GAL A FOG::PARFUSO SEXTAVADO ACO GALVANIZADO A FOGO 24/110']::text[]))) where id = '4af8ba06-8a8d-45ba-8778-95c5788be1ff';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['PARF. SEXT. GAL A FOG::PARFUSO SEXTAVADO ACO GALVANIZADO A FOGO 27/120']::text[]))) where id = '350f68d9-91c0-400d-89aa-8768ec4ee27e';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['PARAF. T POLIDO::PARAFUSO T POLIDO 16-76']::text[]))) where id = '0a24fa11-ae0e-401b-ac66-0e3716f9434b';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['PARAF. T POLIDO::PARAFUSO T POLIDO 18-80']::text[]))) where id = 'faef1d83-c7de-41df-a898-8f200ef30686';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['PARAF. T POLIDO::PARAFUSO T POLIDO 18-100']::text[]))) where id = 'df9992cc-733c-4338-8845-78988162f1ab';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['PARAF. T POLIDO::PARAFUSO T POLIDO 20-114']::text[]))) where id = '5977de12-3a07-4f25-8d95-537272107327';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['PARAF. T POLIDO::PARAFUSO T POLIDO 20-120']::text[]))) where id = 'f23b8b4c-3621-42ad-9768-8a05a54735df';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF EXCENTRICA::REDUCAO FLANGEADA EXCENTRICA PN 10/16 - 80X50']::text[]))) where id = '5a82e782-ba43-4084-90b3-7163fc71fc66';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF EXCENTRICA::REDUCAO FLANGEADA EXCENTRICA PN 10/16 - 100X50']::text[]))) where id = 'e2412342-b926-4d75-b241-eb78000234fe';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF EXCENTRICA::REDUCAO FLANGEADA EXCENTRICA PN 10/16 - 100X80']::text[]))) where id = '363fb9df-b88c-4d1e-a794-cfe4c3439a87';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF EXCENTRICA::REDUCAO FLANGEADA EXCENTRICA PN 10/16 - 150X80']::text[]))) where id = '8e6655fb-b437-4561-9773-5054700c6c65';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF EXCENTRICA::REDUCAO FLANGEADA EXCENTRICA PN 10/16 - 150X85']::text[]))) where id = 'bf5cb3d6-0c2e-443c-a52e-f12568e7d1cf';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF EXCENTRICA::REDUCAO FLANGEADA EXCENTRICA PN 10/16 - 150X100']::text[]))) where id = '2ef37ca7-86d4-4067-a9de-5c708df6335e';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF EXCENTRICA::REDUCAO FLANGEADA EXCENTRICA PN 10/16 - 150X125']::text[]))) where id = '18fc34a8-e489-4a19-84b2-0938720a7844';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF EXCENTRICA::REDUCAO FLANGEADA EXCENTRICA PN 10/16- 200X75']::text[]))) where id = '91aae8bf-94a7-4342-ab5d-2dada231510b';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF EXCENTRICA::REDUCAO FLANGEADA EXCENTRICA PN 10/16 - 200X100']::text[]))) where id = '667f537e-b525-46f1-9327-548667230000';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF EXCENTRICA::REDUCAO FLANGEADA EXCENTRICA PN 10/16 - 200X150']::text[]))) where id = 'ae25b8c9-195e-412d-a125-fd9469d001fa';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF EXCENTRICA::REDUCAO FLANGEADA EXCENTRICA PN 25 - 200X150']::text[]))) where id = '519b7923-e8c4-4682-aec3-9fe8e0aa5ec6';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF EXCENTRICA::REDUCAO FLANGEADA EXCENTRICA PN 10/16 - 250X100']::text[]))) where id = '84fba808-a6dd-4863-9b49-b70784df17cf';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF EXCENTRICA::REDUCAO FLANGEADA EXCENTRICA PN 10/16 - 250X150']::text[]))) where id = '409166be-1638-44de-a877-3b71d16e0fae';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF EXCENTRICA::REDUCAO FLANGEADA EXCENTRICA PN 10/16 - 250X200']::text[]))) where id = 'c8bd70c2-2e75-4e3e-8257-50ed1ec4ae13';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF EXCENTRICA::REDUCAO FLANGEADA EXCENTRICA PN 10/16 - 300X100']::text[]))) where id = 'b21c688e-be67-4a59-83f8-0ecf1d8b03ba';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF EXCENTRICA::REDUCAO FLANGEADA EXCENTRICA PN 10/16 - 300X150']::text[]))) where id = '0e56fab1-154d-4cb8-b61e-ca8e1c31de29';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF EXCENTRICA::REDUCAO FLANGEADA EXCENTRICA PN 10/16 - 300X200']::text[]))) where id = '262f6fac-b489-4058-ad63-7d83bfa5717b';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF EXCENTRICA::REDUCAO FLANGEADA EXCENTRICA PN 10/16 - 300X250']::text[]))) where id = 'dffc9a05-e199-4dbe-b6cb-f91004619a54';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF EXCENTRICA::REDUCAO FLANGEADA EXCENTRICA PN 10/16 - 350X200']::text[]))) where id = '7392e663-55a3-41c6-a93f-643632771f79';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF EXCENTRICA::REDUCAO FLANGEADA EXCENTRICA PN 10/16 - 350X250']::text[]))) where id = '147da4f5-9362-47c0-87ab-c664f8d968b5';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF EXCENTRICA::REDUCAO FLANGEADA EXCENTRICA PN 10/16 - 350X300']::text[]))) where id = '4e91847d-326c-459d-996b-a180169afd3b';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF EXCENTRICA::REDUCAO FLANGEADA EXCENTRICA PN 10/16 - 450X 400']::text[]))) where id = 'd974cc3b-2bac-4261-86df-5461493e2c4d';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF.CONCENTRICA::REDUCAO FLANGEADA CONCENTRICA- PN 10/16 - 80X50']::text[]))) where id = '7c8ab70a-716d-447f-9dbe-cedef88f895f';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF.CONCENTRICA::REDUCAO FLANGEADA CONCENTRICA- PN 10/16 - 100X50']::text[]))) where id = 'e4d4216d-18c0-4f99-9567-4d7bb8d2a95f';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF.CONCENTRICA::REDUCAO FLANGEADA CONCENTRICA- PN 10/16 - 100X80']::text[]))) where id = 'f25148cb-94a5-4d97-a5f1-9377684ed68a';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF.CONCENTRICA::REDUCAO FLANGEADA CONCENTRICA- PN 10/16 - 150X80']::text[]))) where id = '4d07f1e3-4b7f-4601-86f5-2714428f5860';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF.CONCENTRICA::REDUCAO FLANGEADA CONCENTRICA- PN 10/16 - 150X85']::text[]))) where id = '35b31a53-8495-4428-bf22-0919de16aec7';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF.CONCENTRICA::REDUCAO FLANGEADA CONCENTRICA- PN 10/16 - 150X100']::text[]))) where id = 'aa576328-9231-42f8-8b1e-f003448eb99a';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF.CONCENTRICA::REDUCAO FLANGEADA CONCENTRICA- PN 10/16- 150X125']::text[]))) where id = '5b454a1c-b612-4509-8b61-cdef242ff537';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF.CONCENTRICA::REDUCAO FLANGEADA CONCENTRICA- PN 10/16- 200X75']::text[]))) where id = '13ab7316-54ea-4fe7-aa90-8be82e30657a';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF.CONCENTRICA::REDUCAO FLANGEADA CONCENTRICA- PN 10/16- 200X100']::text[]))) where id = 'cc85cf5a-09bb-4b6a-9472-22040d78b08d';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF.CONCENTRICA::REDUCAO FLANGEADA CONCENTRICA- PN 10/16- 200X150']::text[]))) where id = '7cbd31cf-ba6d-4908-8805-35ee1234ea05';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF.CONCENTRICA::REDUCAO FLANGEADA CONCENTRICA- PN 25- 200X150']::text[]))) where id = '0c4526f2-3d43-4154-96d7-39b4126b925a';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF.CONCENTRICA::REDUCAO FLANGEADA CONCENTRICA- PN 10/16- 250X100']::text[]))) where id = '2163d71c-9ad9-4358-badb-ba55a1b84b1b';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF.CONCENTRICA::REDUCAO FLANGEADA CONCENTRICA- PN 10/16- 250X150']::text[]))) where id = '896c20d5-19b5-4d04-bea6-880e0f9f346e';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF.CONCENTRICA::REDUCAO FLANGEADA CONCENTRICA- PN 10/16- 250X 200']::text[]))) where id = '188f8478-b18d-4fe1-9158-a6b830522bbc';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF.CONCENTRICA::REDUCAO FLANGEADA CONCENTRICA- PN 10/16- 300X100']::text[]))) where id = '65ddc944-6ccf-42c5-b59f-f1c0aa01e2a9';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF.CONCENTRICA::REDUCAO FLANGEADA CONCENTRICA- PN 10/16- 300X150']::text[]))) where id = 'feb3e2c9-d315-4d0f-a046-b96d9e81a0b4';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF.CONCENTRICA::REDUCAO FLANGEADA CONCENTRICA- PN 10/16- 300X200']::text[]))) where id = '62aff000-d185-4d9a-8c1c-b6c95d865cd4';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF.CONCENTRICA::REDUCAO FLANGEADA CONCENTRICA- PN 10/16- 300X250']::text[]))) where id = '9f9f0f85-5daf-4c9b-a28b-c37f85eddb66';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF.CONCENTRICA::REDUCAO FLANGEADA CONCENTRICA- PN 10/16- 350X200']::text[]))) where id = '082742e1-5432-4ae2-bf3b-a15ef01ffa0b';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF.CONCENTRICA::REDUCAO FLANGEADA CONCENTRICA- PN 10/16- 350X250']::text[]))) where id = 'd8a8c194-c9f0-4315-9973-f3255a6b6338';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF.CONCENTRICA::REDUCAO FLANGEADA CONCENTRICA- PN 10/16- 350X300']::text[]))) where id = '0fa509c2-0e4d-4c7b-8511-691695cf5e7d';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. FF.CONCENTRICA::REDUCAO FLANGEADA CONCENTRICA- PN 10/16- 450X400']::text[]))) where id = '21f9bbfd-ea36-4177-90f7-040bfa25d1f3';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. P.B JGS::REDUCAO PONTA BOLSA JGS 80X50']::text[]))) where id = 'd5d37069-f074-48b2-bbf5-d3e9a1f8d42f';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. P.B JGS::REDUCAO PONTA BOLSA JGS 100X80']::text[]))) where id = 'ccbede27-e360-4913-a20b-98b999f8044b';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. P.B JGS::REDUCAO PONTA BOLSA JGS 150X80']::text[]))) where id = 'ab0c3413-2c53-4c77-b6b0-09437dd10147';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. P.B JGS::REDUCAO PONTA BOLSA JGS 160X150']::text[]))) where id = 'e0a60338-e0e3-45f8-aa35-60fb22e9bf1a';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. P.B JGS::REDUCAO PONTA BOLSA JGS 200X80']::text[]))) where id = '31adcbda-afa5-4956-a7f5-5483768147da';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. P.B JGS::REDUCAO PONTA BOLSA JGS 200X100']::text[]))) where id = '2cd13974-69d1-4fa6-9b47-f0b7314460b5';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. P.B JGS::REDUCAO PONTA BOLSA JGS 250X150']::text[]))) where id = '1db82b30-8f50-4d4b-ac1f-e7995e13f46a';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. P.B JGS::REDUCAO PONTA BOLSA JGS 300X150']::text[]))) where id = '8c28275e-7b8f-4e15-8502-9bf5a3fb4bab';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. P.B JGS::REDUCAO PONTA BOLSA JGS 300X200']::text[]))) where id = '7ac01bbd-59e5-4814-b413-024163d10996';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['REDUC. P.B JGS::REDUCAO PONTA BOLSA JGS 400X300']::text[]))) where id = 'e8ba9dc9-fc5a-46b9-addf-dbb16886594d';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['PEDESTAL PARA BOMBA::PEDESTAL PARA BOMBA DN 80']::text[]))) where id = '3439fab3-d609-43b8-b6d9-28c9511427ff';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['HIDROMETRO::HIDROMETRO UNI JATO 3/4". 1,5M']::text[]))) where id = '48860133-2be8-4496-8647-2d1e3fbc65a1';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['HIDROMETRO::HIDROMETRO UNI JATO 3/4". 3M']::text[]))) where id = '0ce72e13-acb3-449e-a135-dd5c88db2b4c';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['HIDROMETRO::HIDROMETRO MULTI JATO 3/4" 5M']::text[]))) where id = '26248889-05f1-4740-ba74-f35c45d1ac6e';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['HIDROMETRO::HIDROMETRO MULTI JATO 1.1/2" 20M']::text[]))) where id = '8c765d17-ac3f-46aa-a956-bae4eea20ccc';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['HIDROMETRO::HIDROMETRO MULTI JATO 1" 10M']::text[]))) where id = 'accec0a5-a1db-4a65-a330-e206c1735edd';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['HIDROMETRO::HIDROMETRO WH 2" COMPLETO C/CONEXAO']::text[]))) where id = '4e5b5107-ee56-4f9b-9a97-e497ab92b875';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['HIDROMETRO::HIDROMETRO WH 3" COMPLETO C/CONEXAO']::text[]))) where id = 'a84fb00c-758c-44f4-a1f5-59771031c69f';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['HIDROMETRO::HIDROMETRO WH 4" COMPLETO C/CONEXAO']::text[]))) where id = 'be313b95-9989-4ff1-8e9c-7bae06d34cda';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['MEDIDOR DE GAS::MEDIDOR DE GAS G.06']::text[]))) where id = 'd7bbaed1-de3b-4dbc-94ed-a8db3ee4ee84';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['MEDIDOR DE GAS::MEDIDOR DE GAS G.1']::text[]))) where id = '1945a46f-1e85-4eaa-9ba4-8ed8cf30f43c';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['UNIAO FLEX.ROSC.INTERNA::UNIAO FLEXIVEL ROSCA INTERNA 1.1/2"']::text[]))) where id = '5ce79a6e-092c-4b12-a7ee-47a365a6b0e0';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['UNIAO FLEX.ROSC.INTERNA::UNIAO FLEXIVEL ROSCA INTERNA 1"']::text[]))) where id = '16a347bf-0237-4aaf-9f2b-95016aa43bc8';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['UNIAO FLEX.ROSC.INTERNA::UNIAO FLEXIVEL ROSCA INTERNA 3/4"']::text[]))) where id = 'd7aaf3ae-d36c-4b24-a737-c9e5fc2ef4b9';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['LUV. FLEX.ROSC. EXTERNA::LUVA FLEXIVEL ROSCA EXTERNA 1"']::text[]))) where id = '269b4b73-8d56-458e-9f1f-d25521880b0f';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['LUV. FLEX.ROSC. EXTERNA::LUVA FLEXIVEL ROSCA EXTERNA 3/4"']::text[]))) where id = '824e949b-be0c-42ea-9975-0f342817d98d';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['ANEL ABF C. ALMA METALICA::ANEL ABF C/ ALMA METALICA DN 50']::text[]))) where id = '82fe5ca0-e020-457e-a4c9-5cc4a4f022a2';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['ANEL ABF C. ALMA METALICA::ANEL ABF C/ ALMA METALICA DN 80']::text[]))) where id = '71c120c8-bb2a-4ce9-a47f-df2c5078a152';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['ANEL ABF C. ALMA METALICA::ANEL ABF C/ ALMA METALICA DN 100']::text[]))) where id = '8233ef5d-2c97-43c6-aa38-546c4b47363a';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['ANEL ABF C. ALMA METALICA::ANEL ABF C/ ALMA METALICA DN 150']::text[]))) where id = '13217d55-3b48-4f32-818e-b2d3a16e23a5';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['ANEL ABF C. ALMA METALICA::ANEL ABF C/ ALMA METALICA DN 200']::text[]))) where id = '53cba580-15d0-419e-be38-0588f555c342';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['ANEL ABF C. ALMA METALICA::ANEL ABF C/ ALMA METALICA DN 250']::text[]))) where id = '61ce905f-785b-4f75-aea2-3aba2bda8cc5';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['ANEL ABF C. ALMA METALICA::ANEL ABF C/ ALMA METALICA DN 300']::text[]))) where id = '8ccd7301-a531-4b26-9025-9145cc991252';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['ANEL ABF::ANEL ABF DN 50']::text[]))) where id = 'd1f541b6-ce0d-44c4-b77c-12ad374e6acc';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['ANEL ABF::ANEL ABF DN 80']::text[]))) where id = '8cd1eb52-3b04-47c4-bf12-5a5d8b8ce93d';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['ANEL ABF::ANEL ABF DN 100']::text[]))) where id = 'ebc240b8-959c-4a23-b600-1894b0cbee56';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['ANEL ABF::ANEL ABF DN 125']::text[]))) where id = '455456b3-8b2c-4232-8242-dab51f171b72';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['ANEL ABF::ANEL ABF DN 150']::text[]))) where id = '4de39fe1-fed9-4ee2-9e2d-d29b1e61c0d1';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['ANEL ABF::ANEL ABF DN 200']::text[]))) where id = '27845c68-a8d1-460d-bc6f-9dcd2b40dcf7';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['ANEL ABF::ANEL ABF DN 250']::text[]))) where id = '14061f6c-58f9-4f65-8bdb-6058eb992531';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['ANEL ABF::ANEL ABF DN 300']::text[]))) where id = 'fd027640-df0f-4438-a549-489d51850de9';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['ANEL ABF::ANEL ABF DN 350']::text[]))) where id = 'a02d1363-4110-4897-83f6-6aa9ae4b3e20';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['ANEL ABF::ANEL ABF DN 400']::text[]))) where id = '6e1e7b2f-e573-48d8-bfe3-4a5edff294d9';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['ANEL ABF::ANEL ABF DN 450']::text[]))) where id = '7fef99eb-3aba-4d43-bc4f-c55d88c85772';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['ANEL ABF::ANEL ABF DN 500']::text[]))) where id = 'f92d2dd9-81b5-4a27-bf6f-ed714edcb839';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['ANEL ABF::ANEL ABF DN 550']::text[]))) where id = '7d9dae83-2bb2-4edd-9635-d206e4a2e50b';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['ANEL ABF::ANEL ABF DN 600']::text[]))) where id = '2f3707b6-f4ed-437a-83ca-fa9b8282e1f5';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['ANEL ABF::ANEL ABF DN 650']::text[]))) where id = 'c5cce93a-ff34-4579-a9d1-c1634c2085d7';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['ANEL ABF::ANEL ABF DN 700']::text[]))) where id = '139ffc00-0e0f-4c83-9852-59960e5c1dbe';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VENT. VTF NYL. TRIP.FUNC. ESGOT::VENTOSA VTF NYLON TRIPICE FUNCAO ESGOTO- MARCA A.R.I DN 50']::text[]))) where id = '5fae88aa-5a8c-4750-9c84-118322eff5b3';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VENT. VTF NYL. TRIP.FUNC. ESGOT::VENTOSA VTF NYLON TRIPICE FUNCAO ESGOTO- MARCA A.R.I DN 80']::text[]))) where id = '7cab105d-df4a-4821-a8e9-cd262227ccf3';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VENT. VTF NYL. TRIP.FUNC. ESGOT::VENTOSA VTF NYLON TRIPICE FUNCAO ESGOTO- MARCA A.R.I DN 100']::text[]))) where id = '858883e6-32b2-4a07-9acb-a81bc5a99021';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VOLANTE::VOLANTE DN 50']::text[]))) where id = 'c1e4c7f7-7621-48c1-9ca6-fd5e83b49e4c';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VOLANTE::VOLANTE DN 65/85']::text[]))) where id = 'da9018e8-5771-4b28-8945-880b310157b2';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VOLANTE::VOLANTE 100/150']::text[]))) where id = '0d08aa62-f97c-4a40-9751-b25d9bd4c874';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['VOLANTE::VOLANTE DN 300']::text[]))) where id = '02127feb-017f-43c2-820a-2fc044b6d82e';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['ANEL DE JUNTA MECANICA::ANEL DE JUNTA MECANICA DN 50']::text[]))) where id = '869e5566-02e8-409f-9542-119d254f0a7f';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['ANEL DE JUNTA MECANICA::ANEL DE JUNTA MECANICA DN 80']::text[]))) where id = 'afd4b48f-1d26-4fe3-b460-93b5cae5bd3b';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['ANEL DE JUNTA MECANICA::ANEL DE JUNTA MECANICA DN 100']::text[]))) where id = '88b09ba2-6ba9-4736-86eb-1b95a1d1f2e3';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['ANEL DE JUNTA MECANICA::ANEL DE JUNTA MECANICA DN 200']::text[]))) where id = '0cc101c7-e44d-4163-b56a-62bd6d0d5fd1';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['ANEL DE JUNTA MECANICA::ANEL DE JUNTA MECANICA DN 250']::text[]))) where id = '91bb1ef9-bc99-4342-910d-b92a7611997e';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['ANEL DE JUNTA MECANICA::ANEL DE JUNTA MECANICA DN 300']::text[]))) where id = 'e725cc86-ae0e-4028-b93d-42e821d0bbf2';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['ANEL DE JUNTA MECANICA::ANEL DE JUNTA MECANICA DN 350']::text[]))) where id = '62e921da-f640-4e73-b89d-5adde98c06f1';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['ANEL DE JUNTA MECANICA::ANEL DE JUNTA MECANICA DN 400']::text[]))) where id = '9ecf673c-1eeb-49df-bffd-d1e862b7cd4e';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['ANEL DE JUNTA MECANICA::ANEL DE JUNTA MECANICA DN 500']::text[]))) where id = '88664e59-0642-4b82-8ac1-e0f193461b1b';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['ANEL DE JUNTA MECANICA::ANEL DE JUNTA MECANICA DN 600']::text[]))) where id = 'd9315a62-245c-4f3e-bf45-0b280e70c269';
update public.produtos set apelidos = (select array(select distinct unnest(apelidos || array['ANEL DE JUNTA MECANICA::ANEL DE JUNTA MECANICA DN 700']::text[]))) where id = 'daec3a4d-4525-47ec-a9be-bf386bf834d2';
select (select count(*) from public.produtos p join novos n using (codigo)) produtos_novos,
 (select coalesce(sum(m.quantidade),0) from public.movimentos m join public.produtos p on p.id=m.produto_id join novos n using (codigo)) pecas,
 (select count(*) from public.produtos where cardinality(apelidos)>0) com_apelido;
commit;