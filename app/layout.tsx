import type { Metadata, Viewport } from "next";
import "./globals.css";
import ThemeProvider from "./theme-provider";
import InstallPrompt from "./install-prompt";

export const metadata: Metadata = {
  title: "LOOTIX — Seu hub de Fortnite",
  description: "O hub da comunidade Fortnite: mapa, cosméticos, loja, coleção, criadores, missões e novidades.",
  applicationName: "LOOTIX",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "LOOTIX",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: "/icon.svg",
    shortcut: "/icon.svg",
    apple: "/icon-192.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#07111f",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body><ThemeProvider>{children}</ThemeProvider><InstallPrompt /></body>
    </html>
  );
}
