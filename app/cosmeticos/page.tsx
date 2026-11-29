"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Cosmetic = { id: string; name: string; description?: string; type?: { value?: string; displayValue?: string }; rarity?: { value?: string; displayValue?: string }; images?: { icon?: string; featured?: string; smallIcon?: string }; set?: { name?: string; partOf?: string }; introduction?: { chapter?: string; season?: string; text?: string }; added?: string; shopHistory?: string[] };
const categories = [
  { id: "all", label: "Todos" }, { id: "outfit", label: "Skins" }, { id: "pickaxe", label: "Picaretas" },
  { id: "backpack", label: "Acessórios" }, { id: "glider", label: "Asas-deltas" }, { id: "emote", label: "Emotes" }, { id: "wrap", label: "Envelopamentos" }, { id: "other", label: "Outros" }
];
const rarityNames: Record<string, string> = { common:"Comum",uncommon:"Incomum",rare:"Raro",epic:"Épico",legendary:"Lendário",mythic:"Mítico",marvel:"Série Marvel",dc:"Série DC",dark:"Série Sombria",frozen:"Série Congelada",lava:"Série Lava",slurp:"Série Slurp",gaminglegends:"Lendas dos Games",icon:"Série Ícones",starwars:"Série Star Wars" };

export default function CosmeticsPage() {
  const router = useRouter();
  const [items,setItems] = useState<Cosmetic[]>([]);
  const [owned,setOwned] = useState<Set<string>>(new Set());
  const [favorites,setFavorites] = useState<Set<string>>(new Set());
  const [busyFavorite,setBusyFavorite] = useState("");
  const [userId,setUserId] = useState<string | null>(null);
  const [category,setCategory] = useState("all");
  const [query,setQuery] = useState("");
  const [rarity,setRarity] = useState("all");
  const [setName,setSetName] = useState("all");
  const [season,setSeason] = useState("all");
  const [sort,setSort] = useState("featured");
  const [visible,setVisible] = useState(60);
  const [loading,setLoading] = useState(true);
  const [busyId,setBusyId] = useState("");
  const [error,setError] = useState("");
  const [selectedItem,setSelectedItem] = useState<Cosmetic | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/cosmetics").then(async response => { if (!response.ok) throw new Error("Catálogo indisponível."); return response.json(); })
      .then(payload => { if (active) setItems(Array.isArray(payload?.data) ? payload.data : []); })
      .catch(err => { if (active) setError(err instanceof Error ? err.message : "Falha ao carregar catálogo."); })
      .finally(() => { if (active) setLoading(false); });
    supabase.auth.getUser().then(async ({ data }) => {
      if (!active) return;
      if (data.user) {
        setUserId(data.user.id);
        const [{ data: saved }, { data: savedFavorites }] = await Promise.all([
          supabase.from("user_cosmetics").select("cosmetic_id"),
          supabase.from("user_favorite_cosmetics").select("cosmetic_id")
        ]);
        if (active) {
          setOwned(new Set((saved || []).map(row => row.cosmetic_id)));
          setFavorites(new Set((savedFavorites || []).map(row => row.cosmetic_id)));
        }
      }
    });
    return () => { active = false; };
  }, []);

  const rarities = useMemo(() => Array.from(new Set(items.filter(item => category === "all" || item.type?.value === category).map(item => item.rarity?.value).filter(Boolean))) as string[], [items,category]);
  const sets = useMemo(() => Array.from(new Set(items.map(item => item.set?.name || item.set?.partOf).filter((value): value is string => Boolean(value)))).sort((a,b) => a.localeCompare(b, "pt-BR")), [items]);
  const seasons = useMemo(() => Array.from(new Set(items.map(item => item.introduction?.season).filter((value): value is string => Boolean(value)))).sort((a,b) => a.localeCompare(b, "pt-BR", { numeric: true })), [items]);
  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("pt-BR");
    const result = items.filter(item =>
      (category === "all" || item.type?.value === category) &&
      [item.name, item.set?.name, item.set?.partOf].filter(Boolean).join(" ").toLocaleLowerCase("pt-BR").includes(normalizedQuery) &&
      (rarity === "all" || item.rarity?.value === rarity) &&
      (setName === "all" || (item.set?.name || item.set?.partOf) === setName) &&
      (season === "all" || item.introduction?.season === season)
    );
    if (sort === "name") result.sort((a,b) => a.name.localeCompare(b.name, "pt-BR"));
    if (sort === "newest") result.sort((a,b) => (Date.parse(b.added || "") || 0) - (Date.parse(a.added || "") || 0));
    return result;
  }, [items,category,query,rarity,setName,season,sort]);

  async function toggleFavorite(item: Cosmetic) {
    if (!userId) { router.push("/conta"); return; }
    setBusyFavorite(item.id);
    const isFavorite = favorites.has(item.id);
    if (isFavorite) {
      const { error: deleteError } = await supabase.from("user_favorite_cosmetics").delete().eq("cosmetic_id", item.id);
      if (deleteError) setError(deleteError.message);
      else setFavorites(current => { const next = new Set(current); next.delete(item.id); return next; });
    } else {
      const type = item.type?.value || "other";
      const { error: insertError } = await supabase.from("user_favorite_cosmetics").insert({
        user_id: userId, cosmetic_id: item.id, name: item.name,
        type, rarity: rarityNames[item.rarity?.value || ""] || item.rarity?.displayValue || null,
        image_url: item.images?.featured || item.images?.icon || item.images?.smallIcon || null
      });
      if (insertError) setError(insertError.message);
      else setFavorites(current => new Set(current).add(item.id));
    }
    setBusyFavorite("");
  }

  async function toggleOwned(item: Cosmetic) {
    if (!userId) { router.push("/conta"); return; }
    setBusyId(item.id);
    setError("");
    const isOwned = owned.has(item.id);
    if (isOwned) {
      const { error: deleteError } = await supabase.from("user_cosmetics").delete().eq("cosmetic_id", item.id);
      if (deleteError) setError(deleteError.message);
      else setOwned(current => { const next = new Set(current); next.delete(item.id); return next; });
    } else {
      const type = item.type?.value || "other";
      const safeType = ["outfit","pickaxe","backpack","glider","emote","wrap"].includes(type) ? type : "other";
      const { error: insertError } = await supabase.from("user_cosmetics").insert({
        user_id: userId, cosmetic_id: item.id, name: item.name, type: safeType,
        rarity: rarityNames[item.rarity?.value || ""] || item.rarity?.displayValue || null,
        image_url: item.images?.featured || item.images?.icon || item.images?.smallIcon || null
      });
      if (insertError) setError(insertError.message);
      else setOwned(current => new Set(current).add(item.id));
    }
    setBusyId("");
  }

  return <main className="catalog-page">
    <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/minha-colecao">MINHA COLEÇÃO ({owned.size})</a><a href="/favoritos">FAVORITOS ({favorites.size})</a><a href="/conta">{userId ? "CONTA" : "ENTRAR"}</a></div></header>
    <section className="catalog-hero"><div className="eyebrow">CATÁLOGO COMPLETO • FORTNITE</div><h1>SEU LOOT.<br/><span>SUA HISTÓRIA.</span></h1><p>Explore skins, picaretas, acessórios, asas-deltas, emotes e envelopamentos. Toque em “TENHO” para salvar cada item na sua coleção pessoal.</p></section>
    <div className="catalog-toolbar"><input className="catalog-search" value={query} onChange={e => {setQuery(e.target.value);setVisible(60);}} placeholder="Buscar item, skin ou conjunto..."/><select className="catalog-select" value={rarity} onChange={e => {setRarity(e.target.value);setVisible(60);}}><option value="all">Todas as raridades</option>{rarities.map(value => <option key={value} value={value}>{rarityNames[value] || value}</option>)}</select><select className="catalog-select" value={setName} onChange={e => {setSetName(e.target.value);setVisible(60);}}><option value="all">Todos os conjuntos</option>{sets.map(value => <option key={value} value={value}>{value}</option>)}</select><select className="catalog-select" value={season} onChange={e => {setSeason(e.target.value);setVisible(60);}}><option value="all">Todas as temporadas</option>{seasons.map(value => <option key={value} value={value}>{value}</option>)}</select><select className="catalog-select" value={sort} onChange={e => {setSort(e.target.value);setVisible(60);}}><option value="featured">Ordem original</option><option value="newest">Adicionados recentemente</option><option value="name">Nome: A–Z</option></select></div>
    <div className="collection-filters catalog-category-filters">{categories.map(cat => <button key={cat.id} className={category === cat.id ? "active" : ""} onClick={() => {setCategory(cat.id);setRarity("all");setVisible(60);}}>{cat.label}</button>)}</div>
    <div className="catalog-meta"><span>{loading ? "CARREGANDO..." : error && !items.length ? "CATÁLOGO INDISPONÍVEL" : filtered.length.toLocaleString("pt-BR") + " ITENS ENCONTRADOS"}</span><span>{owned.size} NA SUA COLEÇÃO</span></div>
    {error && <div className="catalog-state">{error}</div>}
    {loading && <div className="catalog-state">Conectando ao catálogo de cosméticos...</div>}
    {!loading && !error && filtered.length === 0 && <div className="catalog-state">Nenhum item encontrado. Tente outra busca.</div>}
    <section className="cosmetic-grid">{filtered.slice(0,visible).map(item => {
      const image = item.images?.featured || item.images?.icon || item.images?.smallIcon;
      const isOwned = owned.has(item.id);
      const rarityLabel = rarityNames[item.rarity?.value || ""] || item.rarity?.displayValue || "Cosmético";
      return <article className={"cosmetic-card rarity-card rarity-" + (item.rarity?.value || "default")} key={item.id}>
        <div className="cosmetic-art">{image ? <img src={image} alt={item.name} loading="lazy"/> : <span>🎮</span>}</div>
        <div className="cosmetic-info"><span className="rarity-label">{rarityLabel}</span><h3 title={item.name}>{item.name}</h3><p>{item.type?.displayValue || item.type?.value || "Cosmético"}</p><button className="cosmetic-details-button" onClick={() => setSelectedItem(item)}>VER DETALHES ↗</button><button className={"favorite-button " + (favorites.has(item.id) ? "is-favorite" : "")} disabled={busyFavorite === item.id} onClick={() => toggleFavorite(item)} aria-label={favorites.has(item.id) ? "Remover dos favoritos" : "Adicionar aos favoritos"}>{busyFavorite === item.id ? "..." : favorites.has(item.id) ? "★ FAVORITO" : "☆ FAVORITAR"}</button><button className={"owned-button " + (isOwned ? "is-owned" : "")} disabled={busyId === item.id} onClick={() => toggleOwned(item)}>{busyId === item.id ? "SALVANDO..." : isOwned ? "✓ TENHO ESTE ITEM" : "＋ TENHO ESTE ITEM"}</button></div>
      </article>;
    })}</section>
    {!loading && filtered.length > visible && <div className="catalog-load"><button onClick={() => setVisible(value => value + 60)}>CARREGAR MAIS ITENS</button></div>}

    {selectedItem && <div className="cosmetic-modal-backdrop" role="presentation" onClick={() => setSelectedItem(null)}>
      <section className="cosmetic-modal" role="dialog" aria-modal="true" aria-label={"Detalhes de " + selectedItem.name} onClick={event => event.stopPropagation()}>
        <button className="cosmetic-modal-close" onClick={() => setSelectedItem(null)} aria-label="Fechar detalhes">✕</button>
        <div className={"cosmetic-modal-art rarity-" + (selectedItem.rarity?.value || "default")}>
          {(selectedItem.images?.featured || selectedItem.images?.icon || selectedItem.images?.smallIcon) && <img src={selectedItem.images?.featured || selectedItem.images?.icon || selectedItem.images?.smallIcon} alt={selectedItem.name}/>}
        </div>
        <div className="cosmetic-modal-info">
          <span className="rarity-label">{rarityNames[selectedItem.rarity?.value || ""] || selectedItem.rarity?.displayValue || "Cosmético"}</span>
          <h2>{selectedItem.name}</h2>
          <p>{selectedItem.description || "Este cosmético faz parte do catálogo de Fortnite."}</p>
          <div className="cosmetic-modal-facts">
            <div><small>TIPO</small><b>{selectedItem.type?.displayValue || selectedItem.type?.value || "Cosmético"}</b></div>
            <div><small>CONJUNTO</small><b>{selectedItem.set?.name || selectedItem.set?.partOf || "Não informado"}</b></div>
            <div><small>CAPÍTULO</small><b>{selectedItem.introduction?.chapter || "Não informado"}</b></div>
            <div><small>TEMPORADA</small><b>{selectedItem.introduction?.season || "Não informado"}</b></div>
          </div>
          <div className="cosmetic-modal-id">ID DO ITEM <code>{selectedItem.id}</code></div>
          <button className="owned-button is-owned" onClick={() => { setSelectedItem(null); void toggleOwned(selectedItem); }}>{owned.has(selectedItem.id) ? "✓ JÁ ESTÁ NA MINHA COLEÇÃO" : "＋ ADICIONAR À MINHA COLEÇÃO"}</button>
        </div>
      </section>
    </div>}

    <footer className="catalog-footer">Os itens são marcados manualmente. A LOOTIX não consulta nem altera seu inventário da Epic Games.</footer>
  </main>;
}
