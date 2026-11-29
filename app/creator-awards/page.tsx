"use client";

import {useEffect,useMemo,useState} from "react";
import {supabase} from "@/lib/supabase";
type Profile={user_id:string;username:string;display_name:string;avatar_url:string|null};
type Post={id:string;user_id:string;created_at:string};
type Follow={following_id:string;created_at:string};
type Like={post_id:string;created_at:string};
type Creator=Profile&{combos:number;likes:number;followers:number;score:number};
const marker="〔LOOTIX COMBO〕";
export default function CreatorAwardsPage(){
 const [creators,setCreators]=useState<Creator[]>([]);const [loading,setLoading]=useState(true);const [error,setError]=useState("");const [windowStart]=useState(()=>new Date(Date.now()-28*86400000));
 useEffect(()=>{let active=true;async function load(){
  const start=windowStart.toISOString();
  const [{data:people,error:pErr},{data:posts,error:postErr},{data:follows,error:fErr}]=await Promise.all([
   supabase.from("user_profiles").select("user_id,username,display_name,avatar_url").eq("is_public",true).limit(1000),
   supabase.from("social_posts").select("id,user_id,created_at").like("body",marker+"%").gte("created_at",start).order("created_at",{ascending:false}).limit(5000),
   supabase.from("social_follows").select("following_id,created_at").eq("status","accepted").gte("created_at",start).limit(10000)
  ]);
  if(!active)return;if(pErr||postErr||fErr){setError("Não foi possível calcular as premiações agora.");setLoading(false);return;}
  const rows=(posts||[]) as Post[];const ids=rows.map(p=>p.id);let likes:Like[]=[];
  if(ids.length){const {data,error:likeError}=await supabase.from("social_post_likes").select("post_id,created_at").in("post_id",ids).gte("created_at",start).limit(20000);if(likeError){setError("As curtidas não puderam ser consultadas.");setLoading(false);return;}likes=(data||[]) as Like[];}
  if(!active)return;const owner:Record<string,string>={},combos:Record<string,number>={},hearts:Record<string,number>={},fans:Record<string,number>={};
  rows.forEach(p=>{owner[p.id]=p.user_id;combos[p.user_id]=(combos[p.user_id]||0)+1;});
  likes.forEach(l=>{const id=owner[l.post_id];if(id)hearts[id]=(hearts[id]||0)+1;});
  ((follows||[]) as Follow[]).forEach(f=>fans[f.following_id]=(fans[f.following_id]||0)+1);
  setCreators(((people||[]) as Profile[]).map(p=>{const c=combos[p.user_id]||0,l=hearts[p.user_id]||0,f=fans[p.user_id]||0;return{...p,combos:c,likes:l,followers:f,score:c*20+l*5+f*2};}).filter(p=>p.combos+p.likes+p.followers>0));setLoading(false);
 }load();return()=>{active=false};},[windowStart]);
 const awards=useMemo(()=>[
  {id:"combo",name:"Mestre dos Combos",desc:"Mais combos publicados nos últimos 28 dias.",icon:"🧩",metric:"combos",suffix:"COMBOS"},
  {id:"favorite",name:"Favorito da Comunidade",desc:"Mais curtidas recebidas em combos no período.",icon:"💚",metric:"likes",suffix:"CURTIDAS"},
  {id:"rising",name:"Estrela em Ascensão",desc:"Mais novos seguidores conquistados no período.",icon:"🚀",metric:"followers",suffix:"SEGUIDORES"},
  {id:"allround",name:"Criador Completo",desc:"Maior pontuação combinando criação, curtidas e seguidores.",icon:"👑",metric:"score",suffix:"PONTOS"}
 ].map(a=>({...a,winner:[...creators].sort((x,y)=>y[a.metric as keyof Creator] as number - (x[a.metric as keyof Creator] as number))[0]||null})),[creators]);
 const end=new Date(windowStart.getTime()+28*86400000);
 const date=(d:Date)=>d.toLocaleDateString("pt-BR",{day:"2-digit",month:"short",year:"numeric"});
 return <main className="profile-page creator-awards-page">
  <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/ranking-criadores">RANKING</a><a href="/creator-hall-of-fame">HALL OF FAME</a><a href="/temporadas-criador">SEASONS</a><a href="/recompensas-criador">INVENTÁRIO</a></div></header>
  <section className="creator-awards-hero"><div className="eyebrow">LOOTIX CREATOR NETWORK / RECONHECIMENTO</div><div className="creator-awards-spark">✦ ✧ ✦</div><h1>CREATOR <span>AWARDS.</span></h1><p>Celebramos quem cria, inspira e movimenta a comunidade. Conheça os destaques calculados com atividade real da LOOTIX.</p><div className="creator-awards-window"><span>JANELA DE APURAÇÃO</span><b>{date(windowStart)} — {date(end)}</b><small>ÚLTIMOS 28 DIAS • RESULTADOS PROVISÓRIOS E ATUALIZADOS AO ABRIR A PÁGINA</small></div></section>
  <section className="creator-awards-grid-section"><div className="eyebrow">AS CATEGORIAS</div><h2>QUEM ESTÁ <span>BRILHANDO?</span></h2>
  {loading?<div className="catalog-state">APURANDO OS DESTAQUES...</div>:error?<div className="catalog-state">{error}</div>:<div className="creator-awards-grid">{awards.map(a=><article className="creator-award-card" key={a.id}><div className="creator-award-top"><span>{a.icon}</span><small>AWARD / 28 DIAS</small></div><h3>{a.name}</h3><p>{a.desc}</p>{a.winner?<a href={"/criador/"+a.winner.username} className="creator-award-winner"><div className="creator-award-avatar">{a.winner.avatar_url?<img src={a.winner.avatar_url} alt=""/>:"🎮"}</div><div><small>DESTAQUE ATUAL</small><b>{a.winner.display_name||a.winner.username}</b><span>@{a.winner.username}</span></div><strong>{a.winner[a.metric as keyof Creator] as number} <small>{a.suffix}</small></strong></a>:<div className="creator-award-empty">Aguardando atividade nesta categoria.</div>}</article>)}</div>}
  <p className="creator-awards-disclaimer">As categorias mostram líderes provisórios, não prêmios já entregues. Empates são exibidos com um destaque principal. A LOOTIX ainda não concede prêmio físico ou item oficial do Fortnite por estas classificações.</p></section>
  <section className="creator-awards-how"><div><div className="eyebrow">COMO PARTICIPAR</div><h2>SUA PRÓXIMA <span>CONQUISTA.</span></h2><p>Monte combos no Skin Lab, publique na comunidade e convide outros jogadores a conhecer suas criações. A atividade pública dos últimos 28 dias alimenta as categorias.</p></div><div className="creator-awards-actions"><a href="/skin-lab">CRIAR COMBO ↗</a><a href="/combo-community">EXPLORAR COMUNIDADE ↗</a><a href="/perfil">MEU PERFIL ↗</a></div></section>
  <div className="season-links"><a href="/ranking-criadores">RANKING GERAL ↗</a><a href="/temporadas-criador">CREATOR SEASONS ↗</a><a href="/missoes-criador">MISSÕES ↗</a><a href="/recompensas-criador">RECOMPENSAS ↗</a></div>
  <footer className="catalog-footer">LOOTIX CREATOR AWARDS • Reconhecimento comunitário independente, não afiliado à Epic Games.</footer>
 </main>;
}
