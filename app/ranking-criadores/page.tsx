"use client";

import { useEffect,useMemo,useState } from "react";
import { supabase } from "@/lib/supabase";

type Profile={user_id:string;username:string;display_name:string;bio:string|null;avatar_url:string|null};
type Post={id:string;user_id:string;body:string;created_at:string};
type Follow={following_id:string;created_at:string};
type Like={post_id:string;created_at:string};
type Creator=Profile&{combos:number;followers:number;likes:number;points:number;division:string;divisionIcon:string;latestAt:number;weeklyCombos:number;weeklyFollowers:number;weeklyLikes:number;weeklyPoints:number};
const marker="〔LOOTIX COMBO〕";
function division(points:number){if(points>=1000)return{name:"ELITE",icon:"👑"};if(points>=500)return{name:"DIAMANTE",icon:"💎"};if(points>=250)return{name:"OURO",icon:"🥇"};if(points>=100)return{name:"PRATA",icon:"🥈"};return{name:"BRONZE",icon:"🥉"};}
export default function CreatorRankingPage(){
 const [creators,setCreators]=useState<Creator[]>([]);const [loading,setLoading]=useState(true);const [error,setError]=useState("");const [period,setPeriod]=useState("ALL");
 useEffect(()=>{let active=true;async function load(){
  const [{data:people,error:pError},{data:posts,error:postError},{data:follows,error:followError}]=await Promise.all([
   supabase.from("user_profiles").select("user_id,username,display_name,bio,avatar_url").eq("is_public",true).limit(1000),
   supabase.from("social_posts").select("id,user_id,body,created_at").like("body",marker+"%").order("created_at",{ascending:false}).limit(5000),
   supabase.from("social_follows").select("following_id,created_at").eq("status","accepted").limit(10000)
  ]);
  if(!active)return;if(pError||postError||followError){setError("Não foi possível carregar o ranking completo agora. Tente novamente.");setLoading(false);return;}
  const comboPosts=(posts||[]) as Post[];const ids=comboPosts.map(p=>p.id);let likeRows:Like[]=[];
  if(ids.length){const {data,error:likeError}=await supabase.from("social_post_likes").select("post_id,created_at").in("post_id",ids).limit(20000);if(likeError){setError("O ranking carregou parcialmente: as curtidas não puderam ser consultadas.");}likeRows=(data||[]) as Like[];}
  if(!active)return;
  const combos:Record<string,number>={},postOwner:Record<string,string>={},followers:Record<string,number>={},likes:Record<string,number>={};
  const weeklyCombos:Record<string,number>={},weeklyFollowers:Record<string,number>={},weeklyLikes:Record<string,number>={};
  const weekCutoff=Date.now()-7*86400000;
  comboPosts.forEach(p=>{combos[p.user_id]=(combos[p.user_id]||0)+1;postOwner[p.id]=p.user_id;if(new Date(p.created_at).getTime()>=weekCutoff)weeklyCombos[p.user_id]=(weeklyCombos[p.user_id]||0)+1;});
  ((follows||[]) as Follow[]).forEach(f=>{followers[f.following_id]=(followers[f.following_id]||0)+1;if(new Date(f.created_at).getTime()>=weekCutoff)weeklyFollowers[f.following_id]=(weeklyFollowers[f.following_id]||0)+1;});
  likeRows.forEach(l=>{const owner=postOwner[l.post_id];if(owner){likes[owner]=(likes[owner]||0)+1;if(new Date(l.created_at).getTime()>=weekCutoff)weeklyLikes[owner]=(weeklyLikes[owner]||0)+1;}});
  const rows=((people||[]) as Profile[]).map(p=>{const count=combos[p.user_id]||0;const fans=followers[p.user_id]||0;const hearts=likes[p.user_id]||0;const points=count*20+hearts*5+fans*2;const wCombos=weeklyCombos[p.user_id]||0;const wFans=weeklyFollowers[p.user_id]||0;const wHearts=weeklyLikes[p.user_id]||0;const wPoints=wCombos*20+wHearts*5+wFans*2;const tier=division(points);const latestAt=Math.max(0,...comboPosts.filter(post=>post.user_id===p.user_id).map(post=>new Date(post.created_at).getTime()));return{...p,combos:count,followers:fans,likes:hearts,points,division:tier.name,divisionIcon:tier.icon,latestAt,weeklyCombos:wCombos,weeklyFollowers:wFans,weeklyLikes:wHearts,weeklyPoints:wPoints};}).filter(p=>p.combos>0).sort((a,b)=>b.points-a.points||b.likes-a.likes||a.username.localeCompare(b.username));
  setCreators(rows);setLoading(false);
 }load();return()=>{active=false};},[]);
 const visible=useMemo(()=>{const rows=period==="WEEK"?creators.filter(c=>c.weeklyPoints>0).sort((a,b)=>b.weeklyPoints-a.weeklyPoints||b.weeklyLikes-a.weeklyLikes||a.username.localeCompare(b.username)):creators;return rows;},[creators,period]);
 const podium=visible.slice(0,3);
 return <main className="profile-page creator-ranking-page">
  <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/discover">DISCOVER</a><a href="/combo-community">COMBO COMMUNITY</a><a href="/ranking">COLECIONADORES</a><a href="/temporadas-criador">CREATOR SEASONS</a><a href="/creator-hall-of-fame">HALL OF FAME</a></div></header>
  <section className="creator-ranking-hero"><div className="eyebrow">LOOTIX CREATOR NETWORK / HALL OF FAME</div><h1>CREATOR <span>RANKING.</span></h1><p>Os criadores que inspiram a comunidade com seus combos. Publique, receba curtidas, conquiste seguidores e suba de divisão. O placar semanal considera a atividade dos últimos 7 dias.</p><div className="creator-ranking-hero-stats"><div><b>{creators.length}</b><span>CRIADORES NO TOP 100</span></div><div><b>{(period==="WEEK"?creators.reduce((n,c)=>n+c.weeklyCombos,0):creators.reduce((n,c)=>n+c.combos,0))}</b><span>COMBOS PUBLICADOS</span></div><div><b>{(period==="WEEK"?creators.reduce((n,c)=>n+c.weeklyLikes,0):creators.reduce((n,c)=>n+c.likes,0))}</b><span>CURTIDAS CONTABILIZADAS</span></div></div><a href="/skin-lab">CRIAR MEU PRIMEIRO COMBO ↗</a></section>
  <section className="creator-ranking-content"><div className="creator-ranking-title"><div><div className="eyebrow">OS NOMES DA COMUNIDADE</div><h2>HALL DA <span>FAMA.</span></h2></div><div className="creator-ranking-tabs"><button className={period==="ALL"?"active":""} onClick={()=>setPeriod("ALL")}>GERAL</button><button className={period==="WEEK"?"active":""} onClick={()=>setPeriod("WEEK")}>ESTA SEMANA</button></div></div>
  {loading?<div className="catalog-state">CALCULANDO O RANKING DOS CRIADORES...</div>:error?<div className="catalog-state">{error}</div>:visible.length===0?<div className="creator-profile-empty"><span>🏆</span><h3>O PRIMEIRO LUGAR ESTÁ ESPERANDO.</h3><p>Publique um combo no Skin Lab para entrar no ranking de criadores.</p><a href="/skin-lab">ABRIR SKIN LAB ↗</a></div>:<>
   <div className="creator-ranking-podium">{podium.map((c,i)=><a href={"/criador/"+c.username} className={"creator-podium-card podium-"+(i+1)} key={c.user_id}><span className="creator-podium-medal">{["🥇","🥈","🥉"][i]}</span><div className="creator-podium-avatar">{c.avatar_url?<img src={c.avatar_url} alt=""/>:"🎮"}</div><b>{c.display_name||c.username}</b><small>@{c.username}</small><strong>{(period==="WEEK"?c.weeklyPoints:c.points).toLocaleString("pt-BR")} PTS</strong><span className="creator-podium-tier">{c.divisionIcon} {c.division}</span></a>)}</div>
   <div className="creator-ranking-table-head"><span>POSIÇÃO / CRIADOR</span><span>DIVISÃO</span><span>COMBOS</span><span>CURTIDAS</span><span>PONTOS</span></div>
   <div className="creator-ranking-list">{visible.slice(0,100).map((c,i)=><article className={"creator-ranking-row "+(i<3?"is-top":"")} key={c.user_id}><b className="creator-ranking-position">{i===0?"🥇":i===1?"🥈":i===2?"🥉":String(i+1).padStart(2,"0")}</b><div className="creator-ranking-person"><div className="creator-ranking-avatar">{c.avatar_url?<img src={c.avatar_url} alt=""/>:"🎮"}</div><div><b>{c.display_name||c.username}</b><small>@{c.username}</small></div></div><span className={"creator-ranking-division division-"+c.division.toLowerCase()}>{c.divisionIcon} {c.division}</span><span className="creator-ranking-number">{period==="WEEK"?c.weeklyCombos:c.combos}</span><span className="creator-ranking-number">♥ {period==="WEEK"?c.weeklyLikes:c.likes}</span><b className="creator-ranking-points">{(period==="WEEK"?c.weeklyPoints:c.points).toLocaleString("pt-BR")}</b><a href={"/criador/"+c.username}>VER PERFIL ↗</a></article>)}</div>
  </>}
  <div className="creator-ranking-season-cta"><div><div className="eyebrow">LOOTIX CREATOR NETWORK</div><h2>PRONTO PARA A PRÓXIMA <span>TEMPORADA?</span></h2><p>Dispute ciclos de quatro semanas, acompanhe seu desempenho e entre para o Hall da Fama dos criadores.</p></div><a href="/temporadas-criador">EXPLORAR CREATOR SEASONS ↗</a></div><div className="creator-ranking-rules"><h3>COMO GANHAR PONTOS?</h3><div><b>+20</b><span>por combo publicado</span></div><div><b>+5</b><span>por curtida recebida</span></div><div><b>+2</b><span>por seguidor</span></div><p>Pontuação comunitária calculada com dados públicos da LOOTIX. Não representa classificação oficial da Epic Games. O período semanal considera combos publicados, curtidas recebidas e seguidores conquistados nos últimos 7 dias. Pontos: +20 por combo, +5 por curtida e +2 por novo seguidor.</p></div>
  </section><footer className="catalog-footer">LOOTIX CREATOR RANKING • Criatividade feita por jogadores.</footer>
 </main>;
}
