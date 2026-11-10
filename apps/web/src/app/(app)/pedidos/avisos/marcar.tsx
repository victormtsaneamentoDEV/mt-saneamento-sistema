"use client";

import { useTransition } from "react";
import { marcarAvisosLidos } from "../acoes";

export function MarcarTodosLidos() {
  const [ocupado, iniciar] = useTransition();
  return (
    <button type="button" disabled={ocupado} onClick={() => iniciar(() => marcarAvisosLidos())} className="text-sm font-medium text-marca">
      Marcar todos como lidos
    </button>
  );
}
