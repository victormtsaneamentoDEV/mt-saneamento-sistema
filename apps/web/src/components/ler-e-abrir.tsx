"use client";

import { useRouter } from "next/navigation";
import { LeitorCodigo } from "./leitor-codigo";

/** Lê o código de barras e abre o produto (ou o lançamento dele). */
export function LerEAbrir({ para = "ficha", rotulo = "Ler código" }: { para?: "ficha" | "lancar"; rotulo?: string }) {
  const router = useRouter();
  return <LeitorCodigo rotulo={rotulo} aoLer={(t) => router.push(`/estoque/abrir?codigo=${encodeURIComponent(t)}${para === "lancar" ? "&para=lancar" : ""}`)} />;
}
