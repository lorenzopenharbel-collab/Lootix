import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LOOTIX — Seu hub de Fortnite",
  description: "Mapa, cosméticos, loja, XP, agenda e novidades de Fortnite em um só lugar.",
  applicationName: "LOOTIX"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}