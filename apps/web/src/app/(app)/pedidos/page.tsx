import type { Metadata } from "next";
import { EmBreve } from "@/components/em-breve";

export const metadata: Metadata = { title: "Pedidos" };

export default function Pedidos() {
  return (
    <EmBreve
      titulo="Pedidos"
      fase="Fase 4"
      itens={["Quadro por etapa (Vendido → Entregue)", "Reserva ao aprovar, baixa ao enviar", "Entrada e parcelas", "Avisos para cada responsável"]}
    />
  );
}
