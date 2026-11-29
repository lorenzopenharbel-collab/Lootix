"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type Story = { id: string; title: string; body: string; image?: string; group: string };
type Offer = { id: string; title: string; image?: string; price?: number; type: string };

function readNews(payload: any): Story[] {
  const root = payload?.data ?? payload;
  const groups = [
    { key: "br", label: "BATTLE ROYALE" },
    { key: "stw", label: "SALVE O MUNDO" },
    { key: "creative", label: "CRIATIVO" },
  ];
  const stories: Story[] = [];
  for (const group of groups) {
    const source = root?.[group.key] ?? root?.[group.key === "br" ? "battleroyale" : group.key];
    const entries = source?.motds ?? source?.messages ?? source?.news ?? [];
    if (Array.isArray(entries)) entries.forEach((item: any, index: number) => {
      stories.push({
        id: String(item?.id ?? group.key + index),
        title: item?.title ?? item?.tileTitle ?? item?.tabTitle ?? "Novidade do Fortnite",
        body: item?.body ?? item?.description ?? item?.shortDescription ?? "",
        image: item?.image ?? item?.tileImage ?? item?.images?.[0]?.url ?? item?.images?.[0],
        group: group.label,
      });
    });
  }
  if (!stories.length && Array.isArray(root?.news)) root.news.forEach((item: any, index: number) => stories.push({
    id: String(item?.id ?? index), title: item?.title ?? "Novidade do Fortnite",
    body: item?.body ?? item?.description ?? "", image: item?.image, group: "FORTNITE"
  }));
  return stories.filter(story => story.title || story.body);
}

function readOffers(payload: any): Offer[] {
  const data = payload?.data;
  let entries: any[] = [];
  if (Array.isArray(data?.entries)) entries = data.entries;
  else if (data && typeof data === "object") entries = Object.values(data).flatMap((section: any) => Array.isArray(section?.entries) ? section.entries : []);
  return entries.slice(0, 8).map((entry: any, index: number) => {
    const item = entry?.items?.[0];
    return {
      id: String(entry?.offerId ?? item?.id ?? index),
      title: entry?.bundle?.name ?? item?.name ?? entry?.items?.map((value: any) => value.name).filter(Boolean).join(" + ") ?? "Oferta Fortnite",
      image: entry?.bundle?.image ?? item?.images?.featured ?? item?.images?.icon ?? item?.images?.smallIcon ?? entry?.newDisplayAsset?.materialInstances?.[0]?.images?.OfferImage,
      price: entry?.finalPrice,
      type: entry?.bundle?.name ? "CONJUNTO" : item?.rarity?.displayValue ?? item?.type?.displayValue ?? "COSMÉTICO",
    };
  });
}

export default function UpdatesPage() {
  const [stories, setStories] = useState<Story[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [newsError, setNewsError] = useState("");
  const [shopError, setShopError] = useState("");
  const [updatedAt, setUpdatedAt] = useState("");
  const [query, setQuery] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    const [newsResult, shopResult] = await Promise.allSettled([
      fetch("/api/news", { cache: "no-store" }).then(async response => {
        if (!response.ok) throw new Error("Notícias indisponíveis neste momento.");
        return response.json();
      }),
      fetch("/api/shop", { cache: "no-store" }).then(async response => {
        if (!response.ok) throw new Error("A loja não respondeu.");
        return response.json();
      })
    ]);
    if (newsResult.status === "fulfilled") {
      setStories(readNews(newsResult.value));
      setNewsError("");
    } else setNewsError(newsResult.reason instanceof Error ? newsResult.reason.message : "Falha ao consultar notícias.");
    if (shopResult.status === "fulfilled") {
      setOffers(readOffers(shopResult.value));
      setShopError("");
    } else setShopError(shopResult.reason instanceof Error ? shopResult.reason.message : "Falha ao consultar loja.");
    setUpdatedAt(new Date().toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }));
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const filteredStories = useMemo(() => stories.filter(story =>
    (story.title + " " + story.body + " " + story.group).toLowerCase().includes(query.toLowerCase())
  ), [stories, query]);

  return <main className="catalog-page updates-page">
    <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/noticias">NOTÍCIAS</a><a href="/loja">LOJA</a><a href="/notificacoes">NOTIFICAÇÕES</a></div></header>
    <section className="updates-hero">
      <div className="eyebrow">RADAR LOOTIX • INFORMAÇÕES DO FORTNITE</div>
      <h1>FIQUE POR <span>DENTRO.</span></h1>
      <p>Um só lugar para acompanhar os comunicados da ilha e conferir uma prévia da rotação atual da loja.</p>
      <div className="updates-actions"><span>ÚLTIMA CONSULTA: {updatedAt || "—"}</span><button onClick={refresh} disabled={refreshing}>{refreshing ? "ATUALIZANDO..." : "↻ ATUALIZAR AGORA"}</button></div>
    </section>
    <section className="updates-section">
      <div className="updates-heading"><div><div className="eyebrow">COMUNICADOS E DESTAQUES</div><h2>RADAR DA <span>ILHA.</span></h2></div><a href="/noticias">VER TODAS AS NOTÍCIAS ↗</a></div>
      <div className="catalog-toolbar"><input className="catalog-search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Buscar novidades..." aria-label="Buscar novidades" /></div>
      {loading && <div className="catalog-state">Consultando as últimas informações...</div>}
      {!loading && newsError && <div className="catalog-state">{newsError} <a href="/noticias">Abrir notícias</a></div>}
      {!loading && !newsError && filteredStories.length === 0 && <div className="catalog-state">Nenhuma novidade encontrada para essa busca.</div>}
      <div className="updates-news-grid">{filteredStories.slice(0, 6).map(story => <article className="updates-news-card" key={story.id}>
        {story.image ? <img src={story.image} alt="" loading="lazy" /> : <div className="updates-news-placeholder">✦</div>}
        <div><span className="rarity-label">{story.group}</span><h3>{story.title}</h3>{story.body && <p>{story.body}</p>}</div>
      </article>)}</div>
    </section>
    <section className="updates-section updates-shop-section">
      <div className="updates-heading"><div><div className="eyebrow">ROTAÇÃO ATUAL</div><h2>DESTAQUES DA <span>LOJA.</span></h2></div><a href="/loja">ABRIR LOJA COMPLETA ↗</a></div>
      {shopError && <div className="catalog-state">{shopError}</div>}
      {!loading && !shopError && offers.length === 0 && <div className="catalog-state">Nenhuma oferta disponível para exibir agora.</div>}
      <div className="updates-offer-grid">{offers.slice(0, 4).map(offer => <article className="updates-offer-card" key={offer.id}>
        <div className="updates-offer-art">{offer.image ? <img src={offer.image} alt={offer.title} loading="lazy" /> : <span>🎮</span>}</div>
        <div><span className="rarity-label">{offer.type}</span><h3>{offer.title}</h3><b>{typeof offer.price === "number" ? offer.price.toLocaleString("pt-BR") + " V-BUCKS" : "VER NA LOJA"}</b></div>
      </article>)}</div>
    </section>
    <div className="updates-disclaimer">As informações são consultadas em serviços comunitários e podem sofrer atrasos ou indisponibilidade. LOOTIX é um projeto independente, sem afiliação com a Epic Games.</div>
    <footer className="catalog-footer">LOOTIX • RADAR DE NOVIDADES</footer>
  </main>;
}
