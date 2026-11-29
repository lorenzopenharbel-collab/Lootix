"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Profile = { user_id:string; username:string; display_name:string; bio:string|null; avatar_url:string|null };
type Follow = { id:string; follower_id:string; following_id:string; status:string };

export default function DiscoverPage(){
 const router=useRouter();
 const [uid,setUid]=useState("");
 const [profiles,setProfiles]=useState<Profile[]>([]);
 const [follows,setFollows]=useState<Follow[]>([]);
 const [collectionCounts,setCollectionCounts]=useState<Record<string,number>>({});
 const [query,setQuery]=useState("");
 const [sort,setSort]=useState<"featured"|"collectors"|"newest">("featured");
 const [busy,setBusy]=useState("");
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");

 useEffect(()=>{let active=true;async function init(){
  const {data:{user}}=await supabase.auth.getUser();
  if(!user){router.replace("/conta");return;}
  if(!active)return;setUid(user.id);
  const [{data:people,error:peopleError},{data:relations,error:relationsError},{data:cosmetics}]=await Promise.all([
   supabase.from("user_profiles").select("user_id,username,display_name,bio,avatar_url").eq("is_public",true).neq("user_id",user.id).limit(120),
   supabase.from("social_follows").select("id,follower_id,following_id,status").eq("status","accepted"),
   supabase.from("user_cosmetics").select("user_id").limit(5000)
  ]);
  if(!active)return;
  if(peopleError||relationsError){setError("Não foi possível carregar a descoberta de jogadores.");setLoading(false);return;}
  const people=(people||[]) as Profile[];const edges=(relations||[]) as Follow[];
  const counts:Record<string,number>={};
  (cosmetics||[]).forEach((row:{user_id:string})=>{counts[row.user_id]=(counts[row.user_id]||0)+1;});
  setProfiles(people);setFollows(edges);setCollectionCounts(counts);setLoading(false);
 }init();return()=>{active=false};},[router]);

 const following=new Set(follows.filter(f=>f.follower_id===uid).map(f=>f.following_id));
 const visible=useMemo(()=>{
  const q=query.trim().toLowerCase();
  const list=profiles.filter(p=>(p.username+" "+p.display_name+" "+(p.bio||"")).toLowerCase().includes(q));
  return list.sort((a,b)=>{
   if(sort==="collectors")return (collectionCounts[b.user_id]||0)-(collectionCounts[a.user_id]||0);
   if(sort==="newest")return b.username.localeCompare(a.username);
   const score=(id:string)=>follows.filter(f=>f.following_id===id).length*3+(collectionCounts[id]||0);
   return score(b.user_id)-score(a.user_id);
  });
 },[profiles,query,sort,collectionCounts,follows]);
 async function follow(p:Profile){
  setBusy(p.user_id);setError("");setNotice("");
  const {error:e}=await supabase.from("social_follows").insert({follower_id:uid,following_id:p.user_id,status:"accepted"});
  if(e)setError(e.code==="23505"?"Você já segue este jogador.":"Não foi possível seguir este jogador.");
  else{setFollows(old=>[...old,{id:"local-"+p.user_id,follower_id:uid,following_id:p.user_id,status:"accepted"}]);setNotice("Você começou a seguir @"+p.username+".");}
  setBusy("");
 }
 if(loading)return <main className="profile-page"><div className="catalog-state">CARREGANDO LOOTIX DISCOVER...</div></main>;
 return <main className="profile-page discover-page">
  <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/social">SOCIAL</a><a href="/amigos">AMIGOS</a><a href="/ranking">RANKING</a><a href="/perfil">MEU PERFIL</a></div></header>
  <section className="discover-hero"><div className="eyebrow">A ILHA É MELHOR EM SQUAD</div><h1>LOOTIX <span>DISCOVER.</span></h1><p>Descubra colecionadores, conheça novos jogadores e encontre sua próxima squad.</p><div className="discover-hero-stats"><div><b>{profiles.length}</b><span>PERFIS PÚBLICOS</span></div><div><b>{follows.length}</b><span>CONEXÕES NA COMUNIDADE</span></div><div><b>{profiles.filter(p=>(collectionCounts[p.user_id]||0)>0).length}</b><span>COLECIONADORES</span></div></div></section>
  {error&&<div className="social-alert">{error}</div>}{notice&&<div className="social-notice">{notice}</div>}
  <section className="discover-controls"><label className="discover-search"><span>⌕</span><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar jogador, nome ou descrição..."/></label><div className="discover-sort"><button className={sort==="featured"?"active":""} onClick={()=>setSort("featured")}>DESTAQUES</button><button className={sort==="collectors"?"active":""} onClick={()=>setSort("collectors")}>COLECIONADORES</button><button className={sort==="newest"?"active":""} onClick={()=>setSort("newest")}>A–Z</button></div></section>
  <section className="discover-results"><div className="discover-results-heading"><div><div className="eyebrow">COMUNIDADE LOOTIX</div><h2>JOGADORES <span>PARA DESCOBRIR.</span></h2></div><b>{visible.length} PERFIS</b></div>
   {visible.length? <div className="discover-grid">{visible.map((p,index)=>{const followerCount=follows.filter(f=>f.following_id===p.user_id).length;const owned=collectionCounts[p.user_id]||0;return <article className="discover-player" key={p.user_id}><div className="discover-card-top"><span>#{String(index+1).padStart(2,"0")}</span><span>{index<3&&sort==="featured"?"✦ EM DESTAQUE":"JOGADOR LOOTIX"}</span></div><a className="discover-avatar" href={"/jogador/"+p.username}>{p.avatar_url?<img src={p.avatar_url} alt=""/>:<span>🎮</span>}</a><h3>{p.display_name||p.username}</h3><small>@{p.username}</small><p>{p.bio||"Explorando o universo Fortnite na LOOTIX."}</p><div className="discover-player-stats"><div><b>{owned}</b><span>ITENS</span></div><div><b>{followerCount}</b><span>SEGUIDORES</span></div></div><div className="discover-card-actions"><a href={"/jogador/"+p.username}>VER PERFIL ↗</a><button disabled={busy===p.user_id||following.has(p.user_id)} onClick={()=>follow(p)}>{following.has(p.user_id)?"✓ SEGUINDO":"＋ SEGUIR"}</button></div></article>})}</div>:<div className="catalog-state">Nenhum jogador encontrado. Tente outra busca.</div>}
  </section>
  <footer className="catalog-footer">LOOTIX DISCOVER • Encontre sua comunidade. Projeto independente de fãs.</footer>
 </main>;
}
