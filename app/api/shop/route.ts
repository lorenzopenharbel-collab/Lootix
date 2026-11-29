export async function GET() {
  try {
    // The shop payload can exceed Next.js's 2 MB Data Cache limit.
    // Avoid caching the upstream fetch in the build data cache; the CDN
    // still receives the explicit response caching policy below.
    const response = await fetch("https://fortnite-api.com/v2/shop?language=pt-BR", {
      cache: "no-store",
      headers: { Accept: "application/json" }
    });
    if (!response.ok) {
      return Response.json({ error: "A loja está temporariamente indisponível." }, { status: 502 });
    }
    const payload = await response.json();
    return Response.json(payload, {
      headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600" }
    });
  } catch {
    return Response.json({ error: "Falha ao conectar com a loja Fortnite." }, { status: 503 });
  }
}
