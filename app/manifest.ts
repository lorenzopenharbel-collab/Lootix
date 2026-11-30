import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "LOOTIX — Fortnite Community Hub",
    short_name: "LOOTIX",
    description:
      "Explore cosméticos, mapa, loja, novidades, missões e a comunidade LOOTIX.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    orientation: "portrait",
    background_color: "#07111f",
    theme_color: "#07111f",
    categories: ["games", "entertainment", "social"],
    lang: "pt-BR",
    prefer_related_applications: false,
    shortcuts: [
      {
        name: "Mapa do Fortnite",
        short_name: "Mapa",
        description: "Abra o mapa e explore os locais.",
        url: "/mapa",
        icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Loja",
        short_name: "Loja",
        description: "Confira a área da loja da LOOTIX.",
        url: "/loja",
        icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Cosméticos",
        short_name: "Cosméticos",
        description: "Explore cosméticos e coleções.",
        url: "/cosmeticos",
        icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "LOOTIX LIVE",
        short_name: "LIVE",
        description: "Acesse a experiência LOOTIX LIVE.",
        url: "/live",
        icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
    ],
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
