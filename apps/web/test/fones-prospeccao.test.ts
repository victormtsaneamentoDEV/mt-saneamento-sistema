import { expect, it } from "vitest";
import { telefonesDaFicha } from "@/lib/prospeccao";
it("fones", () => {
  expect(telefonesDaFicha("(35) 3697-0600 / (35) 9811-1957").map((f) => f.tel)).toEqual(["+553536970600", "+553598111957"]);
  expect(telefonesDaFicha("(19) 541-9622 (número antigo da Receita)")).toEqual([]);
  expect(telefonesDaFicha("(65) 99999-1234")[0].whatsapp).toBe("https://wa.me/5565999991234");
});
