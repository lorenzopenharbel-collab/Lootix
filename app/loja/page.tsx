"use client";

import { useEffect, useMemo, useState } from "react";

type ShopItem = {
  id?: string;
  name?: string;
  description?: string;
  images?: { icon?: string; featured?: string; smallIcon?: string };
  rarity?: { displayValue?: string; value?: string };
  type?: { displayValue?: string };
};
type ShopEntry = {
  offerId?: string;
  finalPrice?: number;
  regularPrice?: number;
  bundle?: { name?: string; info?: string; image?: string };
  items?: ShopItem[];
  newDisplayAsset?: { materialInstances?: Array<{ images?: { OfferImage?: string } }> };
};

const money = (value?: number) => typeof value === "number" ? value.toLocaleString("pt-BR") : "—";

export default function ShopPage() {
  const [entries, setEntries] = useState<ShopEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [updated, setUpdated] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/shop")
      .then(async response => {
        if (!response.ok) throw new Error("Não foi possível carregar a loja agora.");
        return response.json();
      })
      .then(payload => {
        if (!active) return;
        const data = payload?.data;
        let all: ShopEntry[] = [];
        if (Array.isArray(data?.entries)) all = data.entries;
        else if (data && typeof data === "object") {
          all = Object.values(data).flatMap((section: any) => Array.isArray(section?.entries) ? section.entries : []);
        }
        setEntries(all);
        setUpdated(data?.date || data?.updatedAt || "");
        setLoading(false);
      })
      .catch(err => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Erro ao carregar a loja.");
        setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const filtered = useMemo(() => entries.filter(entry => {
    const title = [entry.bundle?.name, ...(entry.items || []).map(item => item.name)].filter(Boolean).join(" ");
    return title.toLowerCase().includes(query.toLowerCase());
  }), [entries, query]);

  return (
    <main className="catalog-page shop-page">
      <header className="catalog-nav">
        <a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a>
        <a className="back-link" href="/">← VOLTAR AO INÍCIO</a>
      </header>
      <section className="catalog-hero shop-hero">
        <div className="eyebrow">LOJA OFICIAL DO JOGO • DADOS ATUALIZADOS AUTOMATICAMENTE</div>
        <h1>LOJA DE<br/><span>ITENS.</span></h1>
        <p>Veja os cosméticos disponíveis na rotação atual e confira os preços em V-Bucks. A lista é carregada automaticamente da API comunitária.</p>
      </section>
      <section className="shop-feature-banner"><div className="shop-feature-copy"><span className="eyebrow">DROP ATUALIZADO · CENTRAL DE OFERTAS</span><h2>SEU PRÓXIMO<br/><span>LOOT FAVORITO.</span></h2><p>Explore a rotação, descubra conjuntos e confira os preços em V-Bucks em um só lugar.</p><a href="#shop-offers">EXPLORAR OFERTAS ↓</a></div><div className="shop-feature-orbit"><div className="shop-orbit-ring"></div><div className="shop-orbit-core">🛍️</div><span className="shop-orbit-tag">LOOTIX<br/>STORE</span><span className="shop-orbit-coin">V-BUCKS</span></div></section>
      <div className="shop-summary">
        <div><span className="shop-summary-icon">🛍️</span><div><b>{entries.length.toLocaleString("pt-BR")}</b><small>OFERTAS NA ROTAÇÃO</small></div></div>
        <div><span className="shop-summary-icon">🪙</span><div><b>V-BUCKS</b><small>PREÇOS DO JOGO</small></div></div>
        <div><span className="shop-summary-icon">↻</span><div><b>15 MIN</b><small>ATUALIZAÇÃO DO SITE</small></div></div>
      </div>
      <div className="catalog-toolbar">
        <input className="catalog-search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar item ou conjunto..." aria-label="Buscar item da loja"/>
      </div>
      <div className="catalog-meta"><span>{loading ? "CARREGANDO LOJA..." : error ? "LOJA INDISPONÍVEL" : `${filtered.length.toLocaleString("pt-BR")} OFERTAS ENCONTRADAS`}</span><span>{updated ? `ROTAÇÃO: ${updated}` : "ROTAÇÃO ATUAL"}</span></div>
      {loading && <div className="catalog-state">Consultando a rotação atual da loja...</div>}
      {error && <div className="catalog-state">{error} Tente atualizar a página em instantes.</div>}
      {!loading && !error && filtered.length === 0 && <div className="catalog-state">Nenhuma oferta encontrada para essa busca.</div>}
      <section className="shop-grid" id="shop-offers">
        {filtered.map((entry, index) => {
          const item = entry.items?.[0];
          const image = entry.bundle?.image || item?.images?.featured || item?.images?.icon || item?.images?.smallIcon || entry.newDisplayAsset?.materialInstances?.[0]?.images?.OfferImage;
          const title = entry.bundle?.name || item?.name || entry.items?.map(value => value.name).filter(Boolean).join(" + ") || "Oferta Fortnite";
          const count = entry.items?.length || 0;
          const discounted = typeof entry.regularPrice === "number" && typeof entry.finalPrice === "number" && entry.regularPrice > entry.finalPrice;
          return <article className="shop-card" key={entry.offerId || item?.id || index}>
            <div className="shop-card-art">{image ? <img src={image} alt={title} loading="lazy"/> : <span>🎮</span>}{discounted && <span className="shop-sale">OFERTA</span>}</div>
            <div className="shop-card-info">
              <span className="rarity-label">{entry.bundle?.name ? "CONJUNTO" : item?.rarity?.displayValue || item?.type?.displayValue || "COSMÉTICO"}</span>
              <h3 title={title}>{title}</h3>
              <p>{count > 1 ? `${count} itens nesta oferta` : item?.description || "Item disponível na rotação atual"}</p>
              <div className="shop-price"><span>🪙</span><b>{money(entry.finalPrice)}</b><small>V-BUCKS</small>{discounted && <del>{money(entry.regularPrice)}</del>}</div>
            </div>
          </article>;
        })}
      </section>
      <footer className="catalog-footer">Os preços são exibidos em V-Bucks conforme a resposta da API e podem mudar quando a loja for atualizada. LOOTIX é independente e não possui vínculo com a Epic Games. Fonte dos dados: Fortnite-API.com.</footer>
    </main>
  );
}
