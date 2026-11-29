"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type FavoriteItem = { id: string; cosmetic_id: string; name: string; type: string; rarity: string | null; image_url: string | null; created_at: string };
export default function FavoritesPage() {
  const router = useRouter();
  const [items,setItems] = useState<FavoriteItem[]>([]);
  const [query,setQuery] = useState("");
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");
  useEffect(() => {
    let active=true;
    async function load() {
      const {data:{user},error:authError}=await supabase.auth.getUser();
      if(!user){router.replace("/conta");return;}
      if(authError){setError(authError.message);setLoading(false);return;}
      const {data,error:dbError}=await supabase.from("user_favorite_cosmetics").select("*").order("created_at",{ascending:false});
      if(!active)return;
      if(dbError)setError(dbError.message);else setItems((data||[]) as FavoriteItem[]);
      setLoading(false);
    }
    load();
    const {data:listener}=supabase.auth.onAuthStateChange((_event,session)=>{if(!session)router.replace("/conta");});
    return ()=>{active=false;listener.subscription.unsubscribe();};
  },[router]);
  const filtered=useMemo(()=>items.filter(item=>item.name.toLowerCase().includes(query.toLowerCase())),[items,query]);
  async function remove(item:FavoriteItem){
    const {error:removeError}=await supabase.from("user_favorite_cosmetics").delete().eq("id",item.id);
    if(removeError)setError(removeError.message);else setItems(current=>current.filter(entry=>entry.id!==item.id));
  }
  return <main className="catalog-page">
    <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/cosmeticos">CATÁLOGO</a><a href="/minha-colecao">MINHA COLEÇÃO</a><button onClick={async()=>{await supabase.auth.signOut();router.push("/");}}>SAIR</button></div></header>
    <section className="catalog-hero"><div className="eyebrow">SUA LISTA DE DESEJOS</div><h1>MEUS<br/><span>FAVORITOS.</span></h1><p>Guarde os cosméticos que você mais gosta. Favoritos ficam separados dos itens que você já possui.</p></section>
    <div className="collection-stats"><div><strong>{items.length}</strong><span>COSMÉTICOS FAVORITADOS</span></div><a href="/cosmeticos">+ EXPLORAR CATÁLOGO</a></div>
    <div className="collection-tools"><input className="catalog-search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar nos favoritos..."/></div>
    {loading&&<div className="catalog-state">CARREGANDO FAVORITOS...</div>}
    {error&&<div className="catalog-state">{error}</div>}
    {!loading&&!error&&filtered.length===0&&<div className="catalog-state">Você ainda não favoritou nenhum item. <a href="/cosmeticos">Explore o catálogo.</a></div>}
    <section className="cosmetic-grid">{filtered.map(item=><article className="cosmetic-card" key={item.id}><div className="cosmetic-art">{item.image_url?<img src={item.image_url} alt={item.name} loading="lazy"/>:<span>🎮</span>}</div><div className="cosmetic-info"><span className="rarity-label">{item.rarity||"Cosmético"}</span><h3>{item.name}</h3><button className="favorite-button is-favorite" onClick={()=>remove(item)}>★ REMOVER DOS FAVORITOS</button></div></article>)}</section>
    <footer className="catalog-footer">Sua lista é privada e vinculada à sua conta LOOTIX.</footer>
  </main>;
}
