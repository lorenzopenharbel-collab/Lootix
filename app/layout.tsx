import type { Metadata } from "next";
import "./globals.css";
import ThemeProvider from "./theme-provider";

export const metadata: Metadata = {
  title: "LOOTIX — Seu hub de Fortnite",
  description: "O hub da comunidade Fortnite: mapa, cosméticos, loja, coleção, criadores, missões e novidades.",
  applicationName: "LOOTIX"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body><ThemeProvider>{children}</ThemeProvider></body>
    </html>
  );
}
