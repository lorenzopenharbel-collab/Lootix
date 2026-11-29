"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type OwnedItem = { id: string; cosmetic_id: string; name: string; type: string; rarity: string | null; image_url: string | null; added_at: string };
const categories = [
  { id: "all", label: "Tudo" }, { id: "outfit", label: "Skins" }, { id: "pickaxe", label: "Picaretas" },
  { id: "backpack", label: "Acessórios" }, { id: "glider", label: "Asas-deltas" }, { id: "emote", label: "Emotes" },
  { id: "wrap", label: "Envelopamentos" }, { id: "other", label: "Outros" }
];

export default function MyCollectionPage() {
  const router = useRouter();
  const [items, setItems] = useState<OwnedItem[]>([]);
  const [catalogTotal, setCatalogTotal] = useState(0);
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (!user) { router.replace("/conta"); return; }
      if (authError) { setError(authError.message); setLoading(false); return; }
      const { data, error: dbError } = await supabase.from("user_cosmetics").select("*").order("added_at", { ascending: false });
      if (!active) return;
      if (dbError) setError(dbError.message);
      else setItems((data || []) as OwnedItem[]);
      setLoading(false);
    }
    load();
    fetch("/api/cosmetics").then(response => response.ok ? response.json() : null).then(payload => {
      if (active && Array.isArray(payload?.data)) setCatalogTotal(payload.data.length);
    }).catch(() => {});
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) router.replace("/conta");
    });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, [router]);

  const filtered = useMemo(() => items.filter(item =>
    (category === "all" || item.type === category) && item.name.toLowerCase().includes(query.toLowerCase())
  ), [items, category, query]);

  async function remove(item: OwnedItem) {
    const { error: deleteError } = await supabase.from("user_cosmetics").delete().eq("id", item.id);
    if (deleteError) setError(deleteError.message);
    else setItems(current => current.filter(entry => entry.id !== item.id));
  }

  async function logout() {
    await supabase.auth.signOut();
    router.push("/");
  }

  return <main className="catalog-page">
    <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/notificacoes">NOTIFICAÇÕES</a><a href="/perfil">MEU PERFIL</a><a href="/conquistas">CONQUISTAS</a><a href="/desafios">DESAFIOS</a><a href="/comparar">COMPARAR</a><a href="/cosmeticos">CATÁLOGO</a><a href="/favoritos">FAVORITOS</a><button onClick={logout}>SAIR</button></div></header>
    <section className="catalog-hero"><div className="eyebrow">SEU INVENTÁRIO PESSOAL</div><h1>MINHA<br/><span>COLEÇÃO.</span></h1><p>Marque os cosméticos que você já possui no Fortnite. Sua coleção fica salva nesta conta e só você pode visualizar ou alterar seus itens.</p></section>
    <section className="collection-stats"><div><strong>{items.length}</strong><span>ITENS NA COLEÇÃO</span></div><div><strong>{new Set(items.map(item => item.type)).size}</strong><span>CATEGORIAS COM ITENS</span></div><div><strong>{catalogTotal ? Math.min(100, Math.round(items.length / catalogTotal * 100)) : 0}%</strong><span>DO CATÁLOGO COLETADO</span></div><a href="/cosmeticos">+ ADICIONAR ITENS</a></section>
    <div className="collection-tools"><input className="catalog-search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar na minha coleção..."/><div className="collection-filters">{categories.map(cat => <button key={cat.id} className={category === cat.id ? "active" : ""} onClick={() => setCategory(cat.id)}>{cat.label}</button>)}</div></div>
    {loading && <div className="catalog-state">CARREGANDO SUA COLEÇÃO...</div>}
    {error && <div className="catalog-state">{error}</div>}
    {!loading && !error && filtered.length === 0 && <div className="catalog-state">Sua coleção ainda não tem itens nesta categoria. <a href="/cosmeticos">Explore o catálogo para adicionar.</a></div>}
    <section className="cosmetic-grid">{filtered.map(item => <article className="cosmetic-card" key={item.id}>
      <div className="cosmetic-art">{item.image_url ? <img src={item.image_url} alt={item.name} loading="lazy"/> : <span>🎮</span>}</div>
      <div className="cosmetic-info"><span className="rarity-label">{item.rarity || "Cosmético"}</span><h3 title={item.name}>{item.name}</h3><button className="owned-button remove" onClick={() => remove(item)}>✓ NA COLEÇÃO · REMOVER</button></div>
    </article>)}</section>
    <footer className="catalog-footer">A coleção é informada manualmente por você e não é sincronizada automaticamente com a conta Epic Games.</footer>
  </main>;
}
