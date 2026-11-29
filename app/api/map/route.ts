import { NextResponse } from "next/server";

export const revalidate = 1800;

export async function GET() {
  try {
    const response = await fetch("https://fortnite-api.com/v1/map?language=pt-BR", {
      next: { revalidate: 1800 },
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      return NextResponse.json({ error: "Não foi possível carregar o mapa agora." }, { status: response.status });
    }
    const payload = await response.json();
    return NextResponse.json(payload, {
      headers: { "Cache-Control": "s-maxage=1800, stale-while-revalidate=7200" },
    });
  } catch {
    return NextResponse.json({ error: "Serviço de mapa temporariamente indisponível." }, { status: 503 });
  }
}
