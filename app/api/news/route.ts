import { NextResponse } from "next/server";

export const revalidate = 600;

export async function GET() {
  try {
    const response = await fetch("https://fortnite-api.com/v2/news?language=pt-BR", {
      next: { revalidate: 600 },
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      return NextResponse.json({ error: "Não foi possível carregar as notícias agora." }, { status: response.status });
    }
    const payload = await response.json();
    return NextResponse.json(payload, {
      headers: { "Cache-Control": "s-maxage=600, stale-while-revalidate=3600" },
    });
  } catch {
    return NextResponse.json({ error: "Serviço de notícias temporariamente indisponível." }, { status: 503 });
  }
}
