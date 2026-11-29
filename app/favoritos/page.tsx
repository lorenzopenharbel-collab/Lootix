"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type FavoriteItem = { id: string; cosmetic_id: string; name: string; type: string; rarity: string | null; image_url: string | null; created_at: string };
export default function FavoritesPage() {
  const router = useRouter();
  const [items,setItems] = useState<FavoriteItem[]>([]);
  const [query,setQuery] = useState("");
  const [typeFilter,setTypeFilter] = useState("all");
  const [sort,setSort] = useState("recent");
  const [shareMessage,setShareMessage] = useState("");
  const [shopIds,setShopIds] = useState<Set<string>>(new Set());
  const [shopLoading,setShopLoading] = useState(true);
  const [shopError,setShopError] = useState("");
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
  useEffect(()=>{
    let active=true;
    fetch("/api/shop")
      .then(async response=>{if(!response.ok)throw new Error("Não foi possível consultar a loja agora.");return response.json();})
      .then(payload=>{
        const data=payload?.data;
        const entries=Array.isArray(data?.entries)?data.entries:
          data&&typeof data==="object"?Object.values(data).flatMap((section:any)=>Array.isArray(section?.entries)?section.entries:[]):[];
        const ids=new Set<string>();
        for(const entry of entries){
          for(const item of entry?.items||[])if(typeof item?.id==="string")ids.add(item.id);
        }
        if(active)setShopIds(ids);
      })
      .catch(error=>{if(active)setShopError(error instanceof Error?error.message:"Falha ao consultar a loja.");})
      .finally(()=>{if(active)setShopLoading(false);});
    return ()=>{active=false;};
  },[]);
  const inShopCount=items.filter(item=>shopIds.has(item.cosmetic_id)).length;
  const filtered=useMemo(()=>{
    const result=items.filter(item=>
      item.name.toLocaleLowerCase("pt-BR").includes(query.toLocaleLowerCase("pt-BR")) &&
      (typeFilter==="all" || item.type===typeFilter)
    );
    if(sort==="name")result.sort((a,b)=>a.name.localeCompare(b.name,"pt-BR"));
    if(sort==="oldest")result.sort((a,b)=>Date.parse(a.created_at)-Date.parse(b.created_at));
    if(sort==="recent")result.sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at));
    return result;
  },[items,query,typeFilter,sort]);
  async function shareWishlist(){
    const summary=items.length
      ? "Minha lista de desejos LOOTIX 🎮\n"+items.map((item,index)=>`${index+1}. ${item.name} — ${item.rarity||"Cosmético"}`).join("\n")
      : "Minha lista de desejos LOOTIX está vazia por enquanto.";
    try{
      if(typeof navigator!=="undefined" && navigator.share){
        await navigator.share({title:"Minha Wishlist LOOTIX",text:summary});
        setShareMessage("Lista pronta para compartilhar!");
      }else if(typeof navigator!=="undefined" && navigator.clipboard){
        await navigator.clipboard.writeText(summary);
        setShareMessage("Resumo copiado! Agora é só colar onde quiser.");
      }else setShareMessage("Seu navegador não permite compartilhar automaticamente.");
    }catch(error){
      if(error instanceof Error && error.name!=="AbortError")setShareMessage("Não foi possível compartilhar agora.");
    }
  }
  async function remove(item:FavoriteItem){
    const {error:removeError}=await supabase.from("user_favorite_cosmetics").delete().eq("id",item.id);
    if(removeError)setError(removeError.message);else setItems(current=>current.filter(entry=>entry.id!==item.id));
  }
  return <main className="catalog-page">
    <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/cosmeticos">CATÁLOGO</a><a href="/minha-colecao">MINHA COLEÇÃO</a><button onClick={async()=>{await supabase.auth.signOut();router.push("/");}}>SAIR</button></div></header>
    <section className="catalog-hero"><div className="eyebrow">SUA LISTA DE DESEJOS</div><h1>MEUS<br/><span>FAVORITOS.</span></h1><p>Guarde os cosméticos que você mais gosta. Favoritos ficam separados dos itens que você já possui.</p></section>
    <div className="collection-stats"><div><strong>{items.length}</strong><span>ITENS NA WISHLIST</span></div><div><strong>{new Set(items.map(item=>item.type)).size}</strong><span>CATEGORIAS SALVAS</span></div><div className="wishlist-tracker-stat"><strong>{shopLoading?"…":inShopCount}</strong><span>{shopLoading?"CONSULTANDO LOJA":"NA LOJA AGORA"}</span></div><button className="wishlist-share" onClick={shareWishlist}>↗ COMPARTILHAR LISTA</button><a href="/cosmeticos">+ EXPLORAR CATÁLOGO</a></div>
    <div className="wishlist-tracker-banner"><div><span className="eyebrow">LOOTIX ITEM TRACKER</span><h2>{shopLoading?"VERIFICANDO A ROTAÇÃO...":inShopCount>0?`${inShopCount} ITEM(NS) DA SUA LISTA NA LOJA!`:"SUA LISTA ESTÁ DE OLHO NA LOJA."}</h2><p>{shopLoading?"Estamos comparando seus favoritos com a rotação atual.":shopError?"Não foi possível confirmar a rotação neste momento.":inShopCount>0?"Encontramos itens da sua wishlist disponíveis na rotação consultada.":"Nenhum dos seus favoritos foi encontrado na rotação consultada."}</p></div><a href="/loja">ABRIR LOJA ↗</a></div><div className="collection-tools"><input className="catalog-search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar na sua lista de desejos..."/><div className="wishlist-controls"><div className="collection-filters"><button className={typeFilter==="all"?"active":""} onClick={()=>setTypeFilter("all")}>TODOS</button>{[["outfit","SKINS"],["pickaxe","PICARETAS"],["backpack","ACESSÓRIOS"],["glider","ASAS-DELTA"],["emote","EMOTES"],["wrap","ENVELOPAMENTOS"]].map(([value,label])=><button key={value} className={typeFilter===value?"active":""} onClick={()=>setTypeFilter(value)}>{label}</button>)}</div><select className="catalog-select" value={sort} onChange={e=>setSort(e.target.value)}><option value="recent">Mais recentes</option><option value="oldest">Mais antigos</option><option value="name">Nome: A–Z</option></select></div>{shareMessage&&<p className="wishlist-feedback" role="status">{shareMessage}</p>}</div>
    {loading&&<div className="catalog-state">CARREGANDO FAVORITOS...</div>}
    {error&&<div className="catalog-state">{error}</div>}
    {!loading&&!error&&filtered.length===0&&<div className="catalog-state">Nenhum item corresponde a este filtro. <button className="wishlist-reset" onClick={()=>{setQuery("");setTypeFilter("all");}}>Limpar filtros</button> ou <a href="/cosmeticos">explore o catálogo.</a></div>}
    <section className="cosmetic-grid">{filtered.map(item=><article className="cosmetic-card" key={item.id}><div className="cosmetic-art">{item.image_url?<img src={item.image_url} alt={item.name} loading="lazy"/>:<span>🎮</span>}{shopIds.has(item.cosmetic_id)&&<span className="wishlist-shop-badge">● NA LOJA AGORA</span>}</div><div className="cosmetic-info"><span className="rarity-label">{item.rarity||"Cosmético"}</span><h3>{item.name}</h3><button className="favorite-button is-favorite" onClick={()=>remove(item)}>★ REMOVER DOS FAVORITOS</button></div></article>)}</section>
    <footer className="catalog-footer">Sua lista é privada e vinculada à sua conta LOOTIX. O rastreador compara os IDs dos cosméticos salvos com a rotação atual da loja; ele não envia alertas em segundo plano. Ao compartilhar, você envia apenas um resumo em texto — seus dados de conta permanecem privados.</footer>
  </main>;
}
