"use client";

import { useEffect,useMemo,useState } from "react";
import { supabase } from "@/lib/supabase";

type Profile={user_id:string;username:string;display_name:string;avatar_url:string|null};
type Post={id:string;user_id:string;created_at:string};
type Follow={following_id:string;created_at:string};
type Like={post_id:string;created_at:string};
type Row=Profile&{combos:number;likes:number;followers:number;points:number};
const marker="〔LOOTIX COMBO〕";
const ANCHOR=new Date(2026,10,30,0,0,0,0);
const CYCLE=28*86400000;
function getSeason(now:Date){const diff=now.getTime()-ANCHOR.getTime();const number=diff<0?1:Math.floor(diff/CYCLE)+1;const start=new Date(ANCHOR.getTime()+(number-1)*CYCLE);const end=new Date(start.getTime()+CYCLE-1);return{number,start,end,upcoming:diff<0};}
function dateLabel(d:Date){return d.toLocaleDateString("pt-BR",{day:"2-digit",month:"short",year:"numeric"});}
export default function CreatorSeasonsPage(){
 const [rows,setRows]=useState<Row[]>([]);const [loading,setLoading]=useState(true);const [error,setError]=useState("");const [now,setNow]=useState<Date|null>(null);
 useEffect(()=>{setNow(new Date());},[]);
 const season=useMemo(()=>now?getSeason(now):null,[now]);
 useEffect(()=>{if(!season||season.upcoming)return;let active=true;async function load(){
  const [{data:people,error:pErr},{data:postRows,error:postErr},{data:followRows,error:followErr}]=await Promise.all([
   supabase.from("user_profiles").select("user_id,username,display_name,avatar_url").eq("is_public",true).limit(1000),
   supabase.from("social_posts").select("id,user_id,created_at").like("body",marker+"%").gte("created_at",season.start.toISOString()).lte("created_at",season.end.toISOString()).order("created_at",{ascending:false}).limit(5000),
   supabase.from("social_follows").select("following_id,created_at").eq("status","accepted").gte("created_at",season.start.toISOString()).lte("created_at",season.end.toISOString()).limit(10000)
  ]);
  if(!active)return;if(pErr||postErr||followErr){setError("Não foi possível carregar a classificação da temporada.");setLoading(false);return;}
  const posts=(postRows||[]) as Post[];const ids=posts.map(p=>p.id);let likes:Like[]=[];
  if(ids.length){const {data,error:likeError}=await supabase.from("social_post_likes").select("post_id,created_at").in("post_id",ids).gte("created_at",season.start.toISOString()).lte("created_at",season.end.toISOString()).limit(20000);if(likeError){setError("A classificação foi carregada parcialmente: curtidas indisponíveis.");}likes=(data||[]) as Like[];}
  if(!active)return;
  const byPost:Record<string,string>={},combos:Record<string,number>={},hearts:Record<string,number>={},fans:Record<string,number>={};
  posts.forEach(p=>{byPost[p.id]=p.user_id;combos[p.user_id]=(combos[p.user_id]||0)+1;});
  likes.forEach(l=>{const owner=byPost[l.post_id];if(owner)hearts[owner]=(hearts[owner]||0)+1;});
  ((followRows||[]) as Follow[]).forEach(f=>fans[f.following_id]=(fans[f.following_id]||0)+1);
  const result=((people||[]) as Profile[]).map(p=>{const c=combos[p.user_id]||0;const l=hearts[p.user_id]||0;const f=fans[p.user_id]||0;return{...p,combos:c,likes:l,followers:f,points:c*20+l*5+f*2};}).filter(p=>p.points>0).sort((a,b)=>b.points-a.points||b.likes-a.likes||a.username.localeCompare(b.username));
  setRows(result);setLoading(false);
 }load();return()=>{active=false};},[season?.number,season?.upcoming]);
 if(!season)return <main className="profile-page"><div className="catalog-state">PREPARANDO CREATOR SEASONS...</div></main>;
 return <main className="profile-page creator-seasons-page">
  <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/ranking-criadores">RANKING</a><a href="/creator-hall-of-fame">HALL OF FAME</a><a href="/missoes-criador">MISSÕES</a><a href="/recompensas-criador">INVENTÁRIO</a></div></header>
  <section className="creator-seasons-hero"><div className="eyebrow">LOOTIX CREATOR NETWORK / COMPETIÇÃO OFICIAL DA PLATAFORMA</div><div className="creator-seasons-kicker">✦ CICLOS DE 4 SEMANAS</div><h1>CREATOR <span>SEASONS.</span></h1><p>Quatro semanas para criar, inspirar e conquistar seu lugar no Hall da Fama. Cada combo, curtida e novo seguidor conta.</p><div className="creator-seasons-status"><span>{season.upcoming?"PRÓXIMA TEMPORADA":"TEMPORADA EM ANDAMENTO"}</span><b>{String(season.number).padStart(2,"0")} / LOOTIX</b></div><div className="creator-seasons-dates"><div><small>INÍCIO</small><strong>{dateLabel(season.start)}</strong></div><div><small>ENCERRAMENTO</small><strong>{dateLabel(season.end)}</strong></div><div><small>DURAÇÃO</small><strong>28 DIAS</strong></div></div></section>
  <section className="creator-seasons-rules"><div><div className="eyebrow">SISTEMA DE PONTUAÇÃO</div><h2>CADA AÇÃO <span>VALE.</span></h2><p>A classificação é calculada com atividade pública registrada durante o ciclo. Os pontos são comunitários e não têm vínculo com a Epic Games.</p></div><div className="creator-season-score"><div><b>+20</b><span>COMBO PUBLICADO</span></div><div><b>+5</b><span>CURTIDA RECEBIDA</span></div><div><b>+2</b><span>NOVO SEGUIDOR</span></div></div></section>
  <section className="creator-seasons-leaderboard"><div className="creator-ranking-title"><div><div className="eyebrow">TEMPORADA {String(season.number).padStart(2,"0")}</div><h2>RACE TO THE <span>TOP.</span></h2></div><a href="/ranking-criadores">RANKING GERAL ↗</a></div>
  {season.upcoming?<div className="creator-season-empty"><span>🚀</span><h3>A PRIMEIRA TEMPORADA COMEÇA EM BREVE.</h3><p>A temporada inaugural começa em {dateLabel(season.start)}. Prepare seus combos no Skin Lab e convide a comunidade para acompanhar seu perfil.</p><a href="/skin-lab">PREPARAR MEUS COMBOS ↗</a></div>:loading?<div className="catalog-state">CALCULANDO A CLASSIFICAÇÃO DA TEMPORADA...</div>:error?<div className="catalog-state">{error}</div>:rows.length===0?<div className="creator-season-empty"><span>🏆</span><h3>O HALL DA FAMA ESTÁ VAZIO.</h3><p>Seja o primeiro a publicar um combo durante esta temporada.</p><a href="/skin-lab">CRIAR PRIMEIRO COMBO ↗</a></div>:<><div className="creator-season-podium">{rows.slice(0,3).map((r,i)=><a href={"/criador/"+r.username} key={r.user_id} className={"creator-season-podium-card place-"+(i+1)}><span>{["🥇","🥈","🥉"][i]}</span><div className="creator-season-avatar">{r.avatar_url?<img src={r.avatar_url} alt=""/>:"🎮"}</div><b>{r.display_name||r.username}</b><small>@{r.username}</small><strong>{r.points.toLocaleString("pt-BR")} PTS</strong></a>)}</div><div className="creator-season-table">{rows.slice(0,50).map((r,i)=><a href={"/criador/"+r.username} className="creator-season-row" key={r.user_id}><b>{String(i+1).padStart(2,"0")}</b><span>{r.display_name||r.username}<small>@{r.username}</small></span><small>{r.combos} combos • {r.likes} curtidas • {r.followers} seguidores</small><strong>{r.points.toLocaleString("pt-BR")} PTS</strong></a>)}</div></>}
  </section>
  <section className="creator-seasons-archive"><div className="eyebrow">SEU LEGADO</div><h2>HALL OF <span>CHAMPIONS.</span></h2><p>Os campeões serão registrados aqui após o encerramento de cada temporada, com base na classificação final verificada.</p><div className="creator-seasons-archive-card"><span>🏛️</span><div><b>ARQUIVO DE CAMPEÕES</b><small>{season.upcoming?"A primeira temporada ainda não começou.":"Nenhuma temporada foi encerrada neste ciclo."}</small></div><strong>EM BREVE</strong></div></section>
  <div className="season-links"><a href="/ranking-criadores">RANKING DOS CRIADORES ↗</a><a href="/missoes-criador">MISSÕES SEMANAIS ↗</a><a href="/recompensas-criador">MINHAS RECOMPENSAS ↗</a><a href="/skin-lab">SKIN LAB ↗</a></div>
  <footer className="catalog-footer">LOOTIX CREATOR SEASONS • Competição comunitária independente. Não afiliada nem patrocinada pela Epic Games.</footer>
 </main>;
}
