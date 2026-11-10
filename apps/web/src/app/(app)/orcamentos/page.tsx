import type { Metadata } from "next";
import { EmBreve } from "@/components/em-breve";

export const metadata: Metadata = { title: "Orçamentos" };

export default function Orcamentos() {
  return (
    <EmBreve
      titulo="Orçamentos"
      fase="Fase 3"
      itens={["Proposta com preço calculado pelo custo", "PDF igual ao modelo atual", "Numeração por vendedor", "Envio por WhatsApp e e-mail"]}
    />
  );
}
