import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MT Saneamento",
    short_name: "MT Saneamento",
    description: "Estoque, orçamentos e pedidos.",
    start_url: "/",
    display: "standalone",
    background_color: "#13307f",
    theme_color: "#13307f",
    lang: "pt-BR",
    icons: [{ src: "/icone.png", sizes: "1000x1000", type: "image/png", purpose: "any" }],
    shortcuts: [
      { name: "Lançar no estoque", url: "/estoque/lancar" },
      { name: "Lançar sem internet", url: "/offline" },
      { name: "Pedidos", url: "/pedidos" },
    ],
  };
}
