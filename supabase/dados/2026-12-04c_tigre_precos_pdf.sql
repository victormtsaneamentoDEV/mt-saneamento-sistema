-- JÁ APLICADO em 04/12/2026 (Victor mandou o PDF da proposta nº 5 TIGRE, 19/11/2026: "coloque no sistema").
-- O orçamento 459 já existia, mas com preços da margem por grupo (total R$ 23.064). Volta aos preços do PDF enviado
-- (total R$ 26.296): só o multiplicador de cada item muda; custo, encargos e o "Voltar ao começo" ficam.
begin;
select set_config('request.jwt.claims','{"sub":"e7c76f8e-9885-429a-bd17-a3761c36b594","role":"authenticated"}',true);
set local role authenticated;
update orcamento_itens i set multiplicador = round(v.p * (1 - i.encargos) / i.custo_com_ipi - 0.000000005, 8)
from (values (1,7633),(2,3387),(3,644),(4,650),(5,697)) v(o,p) where i.orcamento_id=459 and i.ordem=v.o;
commit;
