"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Profile={user_id:string;username:string;display_name:string;bio:string|null;avatar_url:string|null};
type Follow={id:string;follower_id:string;following_id:string;status:string};
const comboMarker="〔LOOTIX COMBO〕";

export default function DiscoverPage(){
 const router=useRouter();
 const [uid,setUid]=useState("");
 const [profiles,setProfiles]=useState<Profile[]>([]);
 const [follows,setFollows]=useState<Follow[]>([]);
 const [collectionCounts,setCollectionCounts]=useState<Record<string,number>>({});
 const [comboCounts,setComboCounts]=useState<Record<string,number>>({});
 const [query,setQuery]=useState("");
 const [sort,setSort]=useState<"featured"|"collectors"|"creators"|"az">("featured");
 const [busy,setBusy]=useState("");
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");

 useEffect(()=>{let active=true;async function init(){
  const {data:{user}}=await supabase.auth.getUser();
  if(!user){router.replace("/conta");return;}
  if(!active)return;setUid(user.id);
  const [{data:people,error:peopleError},{data:relations,error:relationsError},{data:cosmetics,error:cosmeticError},{data:comboPosts,error:comboError}]=await Promise.all([
   supabase.from("user_profiles").select("user_id,username,display_name,bio,avatar_url").eq("is_public",true).neq("user_id",user.id).limit(200),
   supabase.from("social_follows").select("id,follower_id,following_id,status").eq("status","accepted"),
   supabase.from("user_cosmetics").select("user_id").limit(10000),
   supabase.from("social_posts").select("user_id,body").like("body",comboMarker+"%").limit(2000)
  ]);
  if(!active)return;
  if(peopleError||relationsError){setError("Não foi possível carregar todos os perfis. Tente atualizar a página.");setLoading(false);return;}
  if(cosmeticError||comboError)setNotice("Algumas estatísticas podem estar incompletas neste momento.");
  const counts:Record<string,number>={};
  (cosmetics||[]).forEach((row:{user_id:string})=>{counts[row.user_id]=(counts[row.user_id]||0)+1;});
  const creators:Record<string,number>={};
  (comboPosts||[]).forEach((row:{user_id:string})=>{creators[row.user_id]=(creators[row.user_id]||0)+1;});
  setProfiles((people||[]) as Profile[]);setFollows((relations||[]) as Follow[]);setCollectionCounts(counts);setComboCounts(creators);setLoading(false);
 }init();return()=>{active=false};},[router]);

 const following=useMemo(()=>new Set(follows.filter(f=>f.follower_id===uid).map(f=>f.following_id)),[follows,uid]);
 const visible=useMemo(()=>{
  const q=query.trim().toLowerCase();
  const list=profiles.filter(p=>(p.username+" "+p.display_name+" "+(p.bio||"")).toLowerCase().includes(q));
  return list.filter(p=>sort!=="collectors"||(collectionCounts[p.user_id]||0)>0)
   .filter(p=>sort!=="creators"||(comboCounts[p.user_id]||0)>0)
   .sort((a,b)=>{
    if(sort==="az")return (a.display_name||a.username).localeCompare(b.display_name||b.username,"pt-BR");
    if(sort==="collectors")return (collectionCounts[b.user_id]||0)-(collectionCounts[a.user_id]||0);
    if(sort==="creators")return (comboCounts[b.user_id]||0)-(comboCounts[a.user_id]||0);
    const score=(id:string)=>(follows.filter(f=>f.following_id===id).length*3)+(collectionCounts[id]||0)+(comboCounts[id]||0)*5;
    return score(b.user_id)-score(a.user_id);
   });
 },[profiles,query,sort,collectionCounts,comboCounts,follows]);
 async function follow(p:Profile){
  setBusy(p.user_id);setError("");setNotice("");
  const {error:e}=await supabase.from("social_follows").insert({follower_id:uid,following_id:p.user_id,status:"accepted"});
  if(e)setError(e.code==="23505"?"Você já segue este jogador.":"Não foi possível seguir este jogador.");
  else{setFollows(old=>[...old,{id:"local-"+p.user_id,follower_id:uid,following_id:p.user_id,status:"accepted"}]);setNotice("Você começou a seguir @"+p.username+".");}
  setBusy("");
 }
 if(loading)return <main className="profile-page"><div className="catalog-state">CARREGANDO LOOTIX DISCOVER 2.0...</div></main>;
 return <main className="profile-page discover-page discover-v2">
  <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/social">SOCIAL</a><a href="/amigos">AMIGOS</a><a href="/combo-community">COMBOS</a><a href="/ranking">RANKING</a><a href="/ranking-criadores">CREATORS</a><a href="/perfil">MEU PERFIL</a></div></header>
  <section className="discover-hero discover-hero-v2"><div className="eyebrow">ENCONTRE SUA PRÓXIMA SQUAD</div><h1>LOOTIX <span>DISCOVER 2.0.</span></h1><p>Uma comunidade inteira para descobrir. Encontre colecionadores, criadores de combos e jogadores que compartilham seu estilo.</p><div className="discover-hero-stats"><div><b>{profiles.length}</b><span>PERFIS PÚBLICOS</span></div><div><b>{follows.length.toLocaleString("pt-BR")}</b><span>CONEXÕES</span></div><div><b>{Object.keys(collectionCounts).length}</b><span>COLECIONADORES</span></div><div><b>{Object.values(comboCounts).reduce((a,b)=>a+b,0).toLocaleString("pt-BR")}</b><span>COMBOS PUBLICADOS</span></div></div><div className="discover-hero-links"><a href="/combo-community">EXPLORAR COMBOS ↗</a><a href="/amigos">MINHA REDE ↗</a></div></section>
  {error&&<div className="social-alert">{error}</div>}{notice&&<div className="social-notice">{notice}</div>}
  <section className="discover-controls discover-controls-v2"><label className="discover-search"><span>⌕</span><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar jogador, nome ou descrição..."/></label><div className="discover-sort"><button className={sort==="featured"?"active":""} onClick={()=>setSort("featured")}>✦ DESTAQUES</button><button className={sort==="collectors"?"active":""} onClick={()=>setSort("collectors")}>🎒 COLECIONADORES</button><button className={sort==="creators"?"active":""} onClick={()=>setSort("creators")}>🧩 CRIADORES</button><button className={sort==="az"?"active":""} onClick={()=>setSort("az")}>A–Z</button></div></section>
  <section className="discover-results"><div className="discover-results-heading"><div><div className="eyebrow">COMUNIDADE LOOTIX</div><h2>JOGADORES <span>PARA DESCOBRIR.</span></h2></div><b>{visible.length} PERFIS</b></div>
   {visible.length?<div className="discover-grid">{visible.map((p,index)=>{const followerCount=follows.filter(f=>f.following_id===p.user_id).length;const owned=collectionCounts[p.user_id]||0;const combos=comboCounts[p.user_id]||0;return <article className="discover-player discover-player-v2" key={p.user_id}><div className="discover-card-top"><span>#{String(index+1).padStart(2,"0")}</span><span>{sort==="creators"?"✦ CRIADOR":sort==="collectors"?"🎒 COLECIONADOR":index<3&&sort==="featured"?"✦ EM DESTAQUE":"JOGADOR LOOTIX"}</span></div><a className="discover-avatar" href={"/jogador/"+p.username}>{p.avatar_url?<img src={p.avatar_url} alt=""/>:<span>🎮</span>}</a><h3>{p.display_name||p.username}</h3><small>@{p.username}</small><p>{p.bio||"Explorando o universo Fortnite na LOOTIX."}</p><div className="discover-player-stats"><div><b>{owned.toLocaleString("pt-BR")}</b><span>ITENS</span></div><div><b>{followerCount.toLocaleString("pt-BR")}</b><span>SEGUIDORES</span></div><div><b>{combos.toLocaleString("pt-BR")}</b><span>COMBOS</span></div></div><div className="discover-card-actions"><a href={"/jogador/"+p.username}>VER PERFIL ↗</a>{combos>0&&<a href={"/criador/"+p.username}>CREATOR ↗</a>}<button disabled={busy===p.user_id||following.has(p.user_id)} onClick={()=>follow(p)}>{following.has(p.user_id)?"✓ SEGUINDO":busy===p.user_id?"AGUARDE...":"＋ SEGUIR"}</button></div></article>})}</div>:<div className="catalog-state">{query?"Nenhum jogador encontrado. Tente outra busca.":sort==="collectors"?"Ainda não encontramos colecionadores públicos.":sort==="creators"?"Ainda não há criadores de combos para mostrar.":"Nenhum perfil público disponível agora."}</div>}
  </section>
  <section className="discover-bottom-cta"><div><div className="eyebrow">A CRIATIVIDADE DA COMUNIDADE</div><h2>SUA PRÓXIMA IDEIA PODE VIR DAQUI.</h2><p>Veja combos de outros jogadores, encontre inspiração e publique sua própria criação.</p></div><a href="/combo-community">ABRIR COMBO COMMUNITY ↗</a></section>
  <footer className="catalog-footer">LOOTIX DISCOVER 2.0 • Encontre sua comunidade. Projeto independente de fãs.</footer>
 </main>;
}
