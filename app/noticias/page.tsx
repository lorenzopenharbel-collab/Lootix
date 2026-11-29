"use client";

import { useEffect, useMemo, useState } from "react";

type Story = { id: string; title: string; body: string; image?: string; tab: string; date?: string };

function collectStories(payload: any): Story[] {
  const root = payload?.data ?? payload;
  const groups = [
    { key: "br", label: "BATTLE ROYALE" },
    { key: "stw", label: "SALVE O MUNDO" },
    { key: "creative", label: "CRIATIVO" },
  ];
  const result: Story[] = [];
  for (const group of groups) {
    const source = root?.[group.key] ?? root?.[group.key === "br" ? "battleroyale" : group.key];
    const entries = source?.motds ?? source?.messages ?? source?.news ?? [];
    if (Array.isArray(entries)) {
      entries.forEach((item: any, index: number) => {
        const title = item?.title ?? item?.tileTitle ?? item?.tabTitle ?? item?.body ?? "Novidade do Fortnite";
        const body = item?.body ?? item?.description ?? item?.shortDescription ?? "";
        const image = item?.image ?? item?.tileImage ?? item?.images?.[0]?.url ?? item?.images?.[0];
        result.push({ id: String(item?.id ?? group.key + index), title, body, image, tab: group.label, date: item?.date });
      });
    }
  }
  if (!result.length && Array.isArray(root?.news)) {
    root.news.forEach((item: any, index: number) => result.push({
      id: String(item?.id ?? index), title: item?.title ?? "Novidade do Fortnite",
      body: item?.body ?? item?.description ?? "", image: item?.image, tab: "FORTNITE",
    }));
  }
  return result.filter(item => item.title || item.body);
}

export default function NewsPage() {
  const [payload, setPayload] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("TODAS");
  useEffect(() => {
    fetch("/api/news").then(async response => {
      if (!response.ok) throw new Error("Não foi possível carregar as notícias.");
      setPayload(await response.json());
    }).catch(err => setError(err.message)).finally(() => setLoading(false));
  }, []);
  const stories = useMemo(() => collectStories(payload), [payload]);
  const visible = tab === "TODAS" ? stories : stories.filter(story => story.tab === tab);
  return (
    <main className="catalog-page">
      <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><a className="back-link" href="/">← VOLTAR AO INÍCIO</a></header>
      <section className="catalog-hero"><div className="eyebrow">CENTRAL DE INFORMAÇÕES • DADOS AO VIVO</div><h1>NOTÍCIAS <span>DA ILHA.</span></h1><p>Acompanhe os comunicados e destaques publicados no Fortnite. As informações são carregadas da API e podem variar conforme a disponibilidade do serviço.</p></section>
      <div className="news-tabs">{["TODAS", "BATTLE ROYALE", "SALVE O MUNDO", "CRIATIVO"].map(value => <button key={value} className={tab === value ? "active" : ""} onClick={() => setTab(value)}>{value}</button>)}</div>
      {loading && <p className="catalog-state">Carregando notícias da ilha...</p>}
      {error && <p className="catalog-state">{error} Tente novamente mais tarde.</p>}
      {!loading && !error && visible.length === 0 && <p className="catalog-state">Nenhuma notícia foi retornada para esta categoria no momento.</p>}
      <section className="news-grid">
        {visible.map(story => <article className="news-card" key={story.id}>
          {story.image ? <div className="news-image"><img src={story.image} alt="" loading="lazy" /></div> : <div className="news-image news-placeholder">✦</div>}
          <div className="news-info"><span className="rarity-label">{story.tab}</span><h2>{story.title}</h2>{story.body && <p>{story.body}</p>}</div>
        </article>)}
      </section>
      <footer className="catalog-footer">Fonte dos dados: Fortnite-API.com. LOOTIX é um projeto independente, não afiliado à Epic Games. Notícias e imagens pertencem aos respectivos titulares.</footer>
    </main>
  );
}
