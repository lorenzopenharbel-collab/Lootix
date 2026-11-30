"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Profile={user_id:string;username:string;display_name:string;bio:string;is_public:boolean;avatar_url:string|null;profile_theme:string|null;banner_style:string|null;showcase_cosmetic_ids:string[]|null};
type Cosmetic={id:string;name:string;type:string;rarity:string|null;image_url:string|null};
const categoryLabels:Record<string,string>={outfit:"SKIN",pickaxe:"PICARETA",backpack:"ACESSÓRIO",glider:"ASA-DELTA",emote:"EMOTE",wrap:"ENVELOPAMENTO",other:"COSMÉTICO"};

export default function PlayerShowcasePage(){
 const params=useParams<{username:string}>();
 const username=decodeURIComponent(params.username||"").toLowerCase();
 const [profile,setProfile]=useState<Profile|null>(null);
 const [items,setItems]=useState<Cosmetic[]>([]);
 const [loading,setLoading]=useState(true);
 const [missing,setMissing]=useState(false);
 const [copied,setCopied]=useState("");
 const [filter,setFilter]=useState("TODOS");
 useEffect(()=>{let active=true;async function load(){
  const {data,error}=await supabase.from("user_profiles").select("user_id,username,display_name,bio,is_public,avatar_url,profile_theme,banner_style,showcase_cosmetic_ids").eq("username",username).eq("is_public",true).maybeSingle();
  if(!active)return;
  if(error||!data){setMissing(true);setLoading(false);return;}
  const player=data as Profile;setProfile(player);
  const ids=Array.isArray(player.showcase_cosmetic_ids)?player.showcase_cosmetic_ids.slice(0,3):[];
  if(ids.length){const {data:cosmetics}=await supabase.from("user_cosmetics").select("id,name,type,rarity,image_url").eq("user_id",player.user_id).in("id",ids);if(!active)return;const rows=(cosmetics||[]) as Cosmetic[];setItems(ids.map(id=>rows.find(item=>item.id===id)).filter((item):item is Cosmetic=>!!item));}
  setLoading(false);
 }if(username)load();return()=>{active=false};},[username]);
 const categories=useMemo(()=>["TODOS",...new Set(items.map(item=>categoryLabels[item.type]||"COSMÉTICO"))],[items]);
 const visible=filter==="TODOS"?items:items.filter(item=>(categoryLabels[item.type]||"COSMÉTICO")===filter);
 async function share(){const url=window.location.href;const title=(profile?.display_name||profile?.username||"Jogador")+" • LOOTIX SHOWCASE";if(navigator.share){try{await navigator.share({title,text:"Confira minha vitrine de cosméticos na LOOTIX!",url});return;}catch(e){if(e instanceof Error&&e.name==="AbortError")return;}}try{await navigator.clipboard.writeText(url);setCopied("LINK DA VITRINE COPIADO!");}catch{setCopied("COPIE O ENDEREÇO DESTA PÁGINA PARA COMPARTILHAR.");}}
 if(loading)return <main className="profile-page"><div className="catalog-state">CARREGANDO VITRINE...</div></main>;
 if(missing||!profile)return <main className="profile-page"><header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a></header><section className="showcase-empty-page"><div className="eyebrow">LOOTIX SHOWCASE</div><h1>VITRINE <span>INDISPONÍVEL.</span></h1><p>Este perfil não existe ou não está público.</p><a href="/">VOLTAR AO LOOTIX →</a></section></main>;
 return <main className={"profile-page player-showcase-page profile-theme-"+(profile.profile_theme||"classic")}>
  <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href={"/jogador/"+profile.username}>PERFIL COMPLETO</a><a href="/discover">DESCOBRIR</a></div></header>
  <section className={"showcase-hero profile-banner-"+(profile.banner_style||"kevin")}><div className="showcase-hero-avatar">{profile.avatar_url?<img src={profile.avatar_url} alt=""/>:"🎮"}</div><div className="eyebrow">LOOTIX COMMUNITY SHOWCASE</div><h1>{profile.display_name||profile.username}<span>.</span></h1><p>@{profile.username} · {profile.bio||"Minha seleção de cosméticos favoritos."}</p><div className="showcase-hero-meta"><b>{items.length} / 3 ITENS EM DESTAQUE</b><button onClick={share}>COMPARTILHAR VITRINE ↗</button></div>{copied&&<small className="showcase-copy-message" role="status">{copied}</small>}</section>
  <section className="showcase-gallery-section"><div className="showcase-gallery-heading"><div><div className="eyebrow">SELEÇÃO PESSOAL</div><h2>MINHA <span>VITRINE.</span></h2></div><span>{items.length} DESTAQUES</span></div>
   {items.length? <><div className="showcase-category-filters">{categories.map(category=><button key={category} className={filter===category?"active":""} onClick={()=>setFilter(category)}>{category}</button>)}</div><div className="showcase-gallery-grid">{visible.map((item,index)=><article className="showcase-gallery-card" key={item.id}><div className="showcase-gallery-art">{item.image_url?<img src={item.image_url} alt={item.name} loading="lazy"/>:<span>🎮</span>}<b>0{items.indexOf(item)+1}</b></div><div className="showcase-gallery-info"><small>{categoryLabels[item.type]||"COSMÉTICO"} · {item.rarity||"RARIDADE NÃO INFORMADA"}</small><h3>{item.name}</h3></div></article>)}</div></>:<div className="showcase-empty"><span>✦</span><h3>ESTA VITRINE AINDA ESTÁ VAZIA.</h3><p>O jogador ainda não selecionou cosméticos para destacar.</p></div>}
  </section>
  <footer className="catalog-footer">LOOTIX SHOWCASE • Itens cadastrados manualmente pelos jogadores. Não afiliado à Epic Games.</footer>
 </main>;
}
