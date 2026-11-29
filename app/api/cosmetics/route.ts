export const revalidate = 3600;

export async function GET() {
  try {
    const response = await fetch("https://fortnite-api.com/v2/cosmetics/br?language=pt-BR", {
      next: { revalidate: 3600 },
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
