"use client";

import { useEffect, useMemo, useState } from "react";

type Cosmetic = {
  id: string;
  name: string;
  description?: string;
  type?: { value?: string; displayValue?: string };
  rarity?: { value?: string; displayValue?: string };
  images?: { icon?: string; featured?: string; smallIcon?: string };
};

const rarityNames: Record<string, string> = {
  common: "Comum", uncommon: "Incomum", rare: "Raro", epic: "Épico",
  legendary: "Lendário", mythic: "Mítico", marvel: "Série Marvel",
  dc: "Série DC", dark: "Série Sombria", frozen: "Série Congelada",
  lava: "Série Lava", slurp: "Série Slurp", gaminglegends: "Lendas dos Games",
  icon: "Série Ícones", starwars: "Série Star Wars"
};

export default function SkinsPage() {
  const [items, setItems] = useState<Cosmetic[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [rarity, setRarity] = useState("all");
  const [visible, setVisible] = useState(40);

  useEffect(() => {
    let active = true;
    fetch("/api/cosmetics")
      .then(async response => {
        if (!response.ok) throw new Error("O catálogo está temporariamente indisponível.");
        return response.json();
      })
      .then(payload => {
        if (!active) return;
        const data = Array.isArray(payload?.data) ? payload.data : [];
        setItems(data.filter((item: Cosmetic) => item.type?.value === "outfit"));
        setLoading(false);
      })
      .catch(err => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Não foi possível carregar as skins.");
        setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const rarities = useMemo(() => Array.from(new Set(items.map(item => item.rarity?.value).filter(Boolean))) as string[], [items]);
  const filtered = useMemo(() => items.filter(item => {
    const matchesName = item.name.toLowerCase().includes(query.toLowerCase());
    const matchesRarity = rarity === "all" || item.rarity?.value === rarity;
    return matchesName && matchesRarity;
  }), [items, query, rarity]);

  return (
    <main className="catalog-page">
      <header className="catalog-nav">
        <a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a>
        <a className="back-link" href="/">← VOLTAR AO INÍCIO</a>
      </header>
      <section className="catalog-hero">
        <div className="eyebrow">BANCO DE COSMÉTICOS • FORTNITE BATTLE ROYALE</div>
        <h1>CATÁLOGO DE<br/><span>SKINS.</span></h1>
        <p>Pesquise visuais, descubra raridades e explore os personagens disponíveis no universo Fortnite. Os dados são carregados de uma API comunitária e podem mudar conforme as atualizações do jogo.</p>
      </section>
      <div className="catalog-toolbar">
        <input className="catalog-search" value={query} onChange={e => {setQuery(e.target.value);setVisible(40);}} placeholder="Buscar skin pelo nome..." aria-label="Buscar skin"/>
        <select className="catalog-select" value={rarity} onChange={e => {setRarity(e.target.value);setVisible(40);}} aria-label="Filtrar por raridade">
          <option value="all">Todas as raridades</option>
          {rarities.map(value => <option key={value} value={value}>{rarityNames[value] || value}</option>)}
        </select>
      </div>
      <div className="catalog-meta"><span>{loading ? "CARREGANDO CATÁLOGO..." : error ? "CATÁLOGO INDISPONÍVEL" : `${filtered.length.toLocaleString("pt-BR")} SKINS ENCONTRADAS`}</span><span>ATUALIZAÇÃO AUTOMÁTICA • 1H</span></div>
      {loading && <div className="catalog-state">Conectando ao banco de cosméticos...</div>}
      {error && <div className="catalog-state">{error} Atualize a página para tentar novamente.</div>}
      {!loading && !error && filtered.length === 0 && <div className="catalog-state">Nenhuma skin encontrada. Tente outro nome ou raridade.</div>}
      <section className="cosmetic-grid">
        {filtered.slice(0, visible).map(item => {
          const image = item.images?.featured || item.images?.icon || item.images?.smallIcon;
          const rarityName = rarityNames[item.rarity?.value || ""] || item.rarity?.displayValue || "Cosmético";
          return <article className="cosmetic-card" key={item.id}>
            <div className="cosmetic-art">{image ? <img src={image} alt={item.name} loading="lazy"/> : <span>🎮</span>}</div>
            <div className="cosmetic-info"><span className="rarity-label">{rarityName}</span><h3 title={item.name}>{item.name}</h3><p>{item.description || item.type?.displayValue || "Visual Fortnite"}</p></div>
          </article>;
        })}
      </section>
      {!loading && !error && filtered.length > visible && <div className="catalog-load"><button onClick={() => setVisible(value => value + 40)}>CARREGAR MAIS SKINS</button></div>}
      <footer className="catalog-footer">LOOTIX é um projeto independente de fãs e não possui vínculo com a Epic Games. Fortnite e seus elementos são marcas de seus respectivos proprietários. Dados fornecidos por Fortnite-API.com.</footer>
    </main>
  );
}
