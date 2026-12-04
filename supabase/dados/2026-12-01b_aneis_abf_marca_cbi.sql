-- JÁ APLICADO em 01/12/2026 (como o Admin, para os ajustes levarem autor). Não rodar de novo.
-- Victor: "coloca a marca CBI nos anel ABF ao invés de deixar sem marca" — escolheu "só os ABF comuns".
-- Marca CBI criada. 12 "ANEL ABF DN …" com saldo (1.363 peças) passaram de SEM MARCA para CBI por
-- public.corrigir_saldo (SEM MARCA = 0, CBI = saldo), motivo "Anel ABF é marca CBI (Victor, 01/12/2026)".
-- Os 7 "ANEL ABF C/ ALMA METALICA" (código PAM) continuam SEM MARCA. Os ABF sem saldo não tinham o que mover.
insert into marcas (nome) select 'CBI' where not exists (select 1 from marcas where nome = 'CBI');
-- (o ajuste de saldo foi feito pela função corrigir_saldo, produto a produto)
