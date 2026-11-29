export async function GET() {
  try {
    // The full cosmetics catalog is larger than Next.js's 2 MB Data Cache limit.
    // Keep the upstream response out of the build-time data cache and let the
    // CDN cache this API response using the response headers below.
    const response = await fetch("https://fortnite-api.com/v2/cosmetics/br?language=pt-BR", {
      cache: "no-store",
      headers: { Accept: "application/json" }
    });
    if (!response.ok) {
      return Response.json({ error: "Não foi possível carregar o catálogo agora." }, { status: 502 });
    }
    const payload = await response.json();
    return Response.json(payload, {
      headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" }
    });
  } catch {
    return Response.json({ error: "Falha ao conectar com a fonte de cosméticos." }, { status: 503 });
  }
}
