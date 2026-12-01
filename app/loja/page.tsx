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
  brItems?: ShopItem[];
  newDisplayAsset?: {
    materialInstances?: Array<{ images?: { OfferImage?: string } }>;
    renderImages?: Array<{ image?: string }>;
  };
};

const money = (value?: number) => typeof value === "number" ? value.toLocaleString("pt-BR") : "—";
const isDiscounted = (entry: ShopEntry) => typeof entry.regularPrice === "number" && typeof entry.finalPrice === "number" && entry.regularPrice > entry.finalPrice;

export default function ShopPage() {
  const [entries, setEntries] = useState<ShopEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Todas");
  const [rarity, setRarity] = useState("Todas");
  const [offerType, setOfferType] = useState("Todas");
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
        all = all.map(entry => ({
          ...entry,
          items: entry.items ?? entry.brItems ?? [],
          newDisplayAsset: {
            ...entry.newDisplayAsset,
            materialInstances: entry.newDisplayAsset?.materialInstances?.length
              ? entry.newDisplayAsset.materialInstances
              : (entry.newDisplayAsset?.renderImages || [])
                  .filter((render): render is { image: string } => Boolean(render.image))
                  .map(render => ({ images: { OfferImage: render.image } }))
          }
        }));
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

  const categories = useMemo(() => Array.from(new Set(entries.flatMap(entry => (entry.items || []).map(item => item.type?.displayValue).filter((value): value is string => Boolean(value)))).values()).sort((a,b) => a.localeCompare(b, "pt-BR")), [entries]);
  const rarities = useMemo(() => Array.from(new Set(entries.flatMap(entry => (entry.items || []).map(item => item.rarity?.displayValue).filter((value): value is string => Boolean(value)))).values()).sort((a,b) => a.localeCompare(b, "pt-BR")), [entries]);

  const filtered = useMemo(() => entries.filter(entry => {
    const items = entry.items || [];
    const title = [entry.bundle?.name, ...items.map(item => item.name)].filter(Boolean).join(" ").toLowerCase();
    const matchesQuery = title.includes(query.trim().toLowerCase());
    const matchesCategory = category === "Todas" || items.some(item => item.type?.displayValue === category);
    const matchesRarity = rarity === "Todas" || items.some(item => item.rarity?.displayValue === rarity);
    const matchesType = offerType === "Todas" || (offerType === "Conjuntos" ? Boolean(entry.bundle?.name) : offerType === "Ofertas" ? isDiscounted(entry) : !entry.bundle?.name);
    return matchesQuery && matchesCategory && matchesRarity && matchesType;
  }), [entries, query, category, rarity, offerType]);

  const clearFilters = () => { setQuery(""); setCategory("Todas"); setRarity("Todas"); setOfferType("Todas"); };

  return (
    <main className="catalog-page shop-page">
      <header className="catalog-nav">
        <a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a>
        <a className="back-link" href="/">← VOLTAR AO INÍCIO</a>
      </header>
      <section className="catalog-hero shop-hero">
        <div className="eyebrow">LOJA DO FORTNITE • DADOS ATUALIZADOS AUTOMATICAMENTE</div>
        <h1>LOJA DE<br/><span>ITENS.</span></h1>
        <p>Explore a rotação atual, encontre conjuntos, filtre por raridade e categoria e confira os preços em V-Bucks.</p>
      </section>
      <section className="shop-feature-banner"><div className="shop-feature-copy"><span className="eyebrow">DROP ATUALIZADO · CENTRAL DE OFERTAS</span><h2>SEU PRÓXIMO<br/><span>LOOT FAVORITO.</span></h2><p>Explore a rotação, descubra conjuntos e confira os preços em V-Bucks em um só lugar.</p><a href="#shop-offers">EXPLORAR OFERTAS ↓</a></div><div className="shop-feature-orbit"><div className="shop-orbit-ring"></div><div className="shop-orbit-core">🛍️</div><span className="shop-orbit-tag">LOOTIX<br/>STORE</span><span className="shop-orbit-coin">V-BUCKS</span></div></section>
      <div className="shop-summary">
        <div><span className="shop-summary-icon">🛍️</span><div><b>{entries.length.toLocaleString("pt-BR")}</b><small>OFERTAS NA ROTAÇÃO</small></div></div>
        <div><span className="shop-summary-icon">🪙</span><div><b>V-BUCKS</b><small>PREÇOS DO JOGO</small></div></div>
        <div><span className="shop-summary-icon">↻</span><div><b>15 MIN</b><small>ATUALIZAÇÃO DO SITE</small></div></div>
      </div>
      <div className="shop-filter-panel">
        <div className="shop-filter-heading"><div><span className="eyebrow">ENCONTRE SEU PRÓXIMO DROP</span><h2>FILTRAR <span>OFERTAS.</span></h2></div><button type="button" onClick={clearFilters}>LIMPAR FILTROS ↺</button></div>
        <div className="shop-filter-controls">
          <label className="shop-search-field"><span>⌕</span><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar skin, item ou conjunto..." aria-label="Buscar item da loja"/></label>
          <label><span>CATEGORIA</span><select value={category} onChange={e => setCategory(e.target.value)}><option>Todas</option>{categories.map(value => <option key={value}>{value}</option>)}</select></label>
          <label><span>RARIDADE</span><select value={rarity} onChange={e => setRarity(e.target.value)}><option>Todas</option>{rarities.map(value => <option key={value}>{value}</option>)}</select></label>
          <label><span>TIPO DE OFERTA</span><select value={offerType} onChange={e => setOfferType(e.target.value)}><option>Todas</option><option>Conjuntos</option><option>Ofertas</option><option>Itens individuais</option></select></label>
        </div>
      </div>
      <div className="catalog-meta"><span>{loading ? "CARREGANDO LOJA..." : error ? "LOJA INDISPONÍVEL" : `${filtered.length.toLocaleString("pt-BR")} DE ${entries.length.toLocaleString("pt-BR")} OFERTAS`}</span><span>{updated ? `ROTAÇÃO: ${updated}` : "ROTAÇÃO ATUAL"}</span></div>
      {loading && <div className="catalog-state">Consultando a rotação atual da loja...</div>}
      {error && <div className="catalog-state">{error} Tente atualizar a página em instantes.</div>}
      {!loading && !error && filtered.length === 0 && <div className="catalog-state">Nenhuma oferta encontrada com esses filtros. Experimente limpar ou alterar sua busca.</div>}
      <section className="shop-grid" id="shop-offers">
        {filtered.map((entry, index) => {
          const item = entry.items?.[0];
          const itemWithImage = entry.items?.find(value => value.images?.featured || value.images?.icon || value.images?.smallIcon);
          const image = entry.bundle?.image || entry.newDisplayAsset?.materialInstances?.[0]?.images?.OfferImage || itemWithImage?.images?.featured || itemWithImage?.images?.icon || itemWithImage?.images?.smallIcon;
          const title = entry.bundle?.name || item?.name || entry.items?.map(value => value.name).filter(Boolean).join(" + ") || "Oferta Fortnite";
          const count = entry.items?.length || 0;
          const discounted = isDiscounted(entry);
          const itemNames = (entry.items || []).slice(0, 3).map(value => value.name).filter((name): name is string => Boolean(name));
          return <article className="shop-card" key={entry.offerId || item?.id || index}>
            <div className="shop-card-art">{image ? <img src={image} alt={title} loading="lazy"/> : <span>🎮</span>}{discounted && <span className="shop-sale">OFERTA</span>}{entry.bundle?.name && <span className="shop-bundle-tag">CONJUNTO</span>}</div>
            <div className="shop-card-info">
              <span className="rarity-label">{entry.bundle?.name ? "CONJUNTO" : item?.rarity?.displayValue || item?.type?.displayValue || "COSMÉTICO"}</span>
              <h3 title={title}>{title}</h3>
              <p>{entry.bundle?.info || (count > 1 ? `${count} itens nesta oferta` : item?.description || "Item disponível na rotação atual")}</p>
              {itemNames.length > 1 && <div className="shop-card-items">{itemNames.map((name, itemIndex) => <span key={name + itemIndex}>{name}</span>)}{count > 3 && <small>+{count - 3} itens</small>}</div>}
              <div className="shop-price"><span>🪙</span><b>{money(entry.finalPrice)}</b><small>V-BUCKS</small>{discounted && <del>{money(entry.regularPrice)}</del>}</div>
            </div>
          </article>;
        })}
      </section>
      <footer className="catalog-footer">Os preços são exibidos em V-Bucks conforme a resposta da API e podem mudar quando a loja for atualizada. LOOTIX é independente e não possui vínculo com a Epic Games. Fonte dos dados: Fortnite-API.com.</footer>
    </main>
  );
}
