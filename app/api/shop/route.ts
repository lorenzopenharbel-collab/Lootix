export const revalidate = 900;

export async function GET() {
  try {
    const response = await fetch("https://fortnite-api.com/v2/shop?language=pt-BR", {
      next: { revalidate: 900 },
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
