import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Feedback } from "@/components/feedback";
import { RegistrarSW } from "@/components/offline";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: { default: "MT Saneamento", template: "%s · MT Saneamento" },
  description: "Estoque, orçamentos e pedidos da MT Saneamento.",
  applicationName: "MT Saneamento",
  icons: { icon: "/icone.png", apple: "/icone.png" },
};

// Servidor em São Paulo, ao lado do banco (sa-east-1): cada consulta leva poucos milissegundos.
export const preferredRegion = "gru1";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#13307f" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1220" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={inter.variable}>
      <body className="min-h-dvh antialiased">
        <RegistrarSW />
        <Feedback>{children}</Feedback>
      </body>
    </html>
  );
}
