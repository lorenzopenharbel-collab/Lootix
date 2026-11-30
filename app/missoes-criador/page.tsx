"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Post={id:string;user_id:string;body:string;created_at:string};
type Relation={id:string;follower_id:string;following_id:string;created_at?:string};
type Like={id:string;post_id:string;user_id:string;created_at?:string};
type Reward={id:string;mission_key:string;reward_kind:"EMBLEMA"|"TÍTULO";reward_id:string;week_start:string;claimed_at:string};
const marker="〔LOOTIX COMBO〕";
const missions=[
 {id:"publish3",icon:"🧩",title:"ARTISTA DA ILHA",description:"Publique 3 combos na Combo Community nesta semana.",goal:3,reward:"Emblema • Criador em Ação",kind:"posts"},
 {id:"likes10",icon:"♥",title:"INSPIRAÇÃO DA COMUNIDADE",description:"Receba 10 curtidas nos seus combos nesta semana.",goal:10,reward:"Título • Inspiração",kind:"likes"},
 {id:"followers3",icon:"👥",title:"NOVA AUDIÊNCIA",description:"Conquiste 3 novos seguidores nesta semana.",goal:3,reward:"Emblema • Em Ascensão",kind:"followers"},
 {id:"publish1",icon:"🚀",title:"PRESENÇA CRIATIVA",description:"Publique pelo menos um combo nesta semana.",goal:1,reward:"Título • Criador Ativo",kind:"posts"}
];
function weekStart(){const d=new Date();d.setHours(0,0,0,0);const day=(d.getDay()+6)%7;d.setDate(d.getDate()-day);return d.toISOString();}
export default function CreatorMissionsPage(){
 const router=useRouter();
 const [username,setUsername]=useState("");
 const [posts,setPosts]=useState<Post[]>([]);
 const [likes,setLikes]=useState<Like[]>([]);
 const [follows,setFollows]=useState<Relation[]>([]);
 const [rewards,setRewards]=useState<Reward[]>([]);
 const [claiming,setClaiming]=useState("");
 const [notice,setNotice]=useState("");
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 const [week,setWeek]=useState("");
 useEffect(()=>{let active=true;async function load(){
  const {data:{user}}=await supabase.auth.getUser();
  if(!user){router.replace("/conta");return;}
  if(!active)return;
  const since=weekStart();setWeek(since);
  const [{data:profile},{data:postRows,error:postError},{data:likeRows,error:likeError},{data:followRows,error:followError},{data:rewardRows,error:rewardError}]=await Promise.all([
   supabase.from("user_profiles").select("username").eq("user_id",user.id).maybeSingle(),
   supabase.from("social_posts").select("id,user_id,body,created_at").eq("user_id",user.id).gte("created_at",since).like("body",marker+"%").order("created_at",{ascending:false}).limit(100),
   supabase.from("social_post_likes").select("id,post_id,user_id,created_at").gte("created_at",since).limit(5000),
   supabase.from("social_follows").select("id,follower_id,following_id,created_at").eq("following_id",user.id).eq("status","accepted").gte("created_at",since).limit(1000),
   supabase.from("user_creator_rewards").select("id,mission_key,reward_kind,reward_id,week_start,claimed_at").eq("user_id",user.id).order("claimed_at",{ascending:false}).limit(100)
  ]);
  if(!active)return;
  if(postError||likeError||followError||rewardError)setError("Algumas missões podem estar com dados incompletos. Tente atualizar.");
  setUsername(profile?.username||user.user_metadata?.username||"jogador");
  setPosts((postRows||[]) as Post[]);setLikes((likeRows||[]) as Like[]);setFollows((followRows||[]) as Relation[]);setRewards((rewardRows||[]) as Reward[]);setLoading(false);
 }load();return()=>{active=false};},[router]);
 const stats=useMemo(()=>({posts:posts.length,likes:likes.filter(l=>posts.some(p=>p.id===l.post_id)).length,followers:follows.length}),[posts,likes,follows]);
 const progress=(kind:string)=>kind==="posts"?stats.posts:kind==="likes"?stats.likes:stats.followers;
 const completed=missions.filter(m=>progress(m.kind)>=m.goal).length;
 const currentWeek=week?week.slice(0,10):"";
 const claimed=(id:string)=>rewards.some(r=>r.mission_key===id&&r.week_start===currentWeek);
 async function claim(id:string){setClaiming(id);setError("");setNotice("");const {data,error:e}=await supabase.rpc("claim_creator_mission",{p_mission_key:id});if(e){setError("Não foi possível resgatar agora. Atualize e tente novamente.");}else{const result=Array.isArray(data)?data[0]:data;if(result?.status==="claimed"){setNotice("Recompensa resgatada! Ela já está no seu inventário de criador.");const {data:rows}=await supabase.from("user_creator_rewards").select("id,mission_key,reward_kind,reward_id,week_start,claimed_at").eq("user_id",(await supabase.auth.getUser()).data.user?.id||"").order("claimed_at",{ascending:false});setRewards((rows||[]) as Reward[]);}else if(result?.status==="already_claimed"){setNotice("Você já resgatou esta recompensa nesta semana.");}else if(result?.status==="not_completed"){setError("Missão ainda não concluída. Progresso confirmado no servidor: "+result.progress+"/"+result.goal+".");}else{setError("Não foi possível confirmar o resgate.");}}setClaiming("");}
 const start=week?new Date(week):new Date();
 const end=new Date(start);end.setDate(end.getDate()+7);
 const dateRange=start.toLocaleDateString("pt-BR",{day:"2-digit",month:"short"})+" – "+new Date(end.getTime()-86400000).toLocaleDateString("pt-BR",{day:"2-digit",month:"short"});
 if(loading)return <main className="profile-page"><div className="catalog-state">CARREGANDO CREATOR MISSIONS...</div></main>;
 return <main className="profile-page creator-missions-page">
  <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/creator-hub">CREATOR HUB</a><a href={"/criador/"+username}>MEU CREATOR PROFILE</a><a href="/ranking-criadores">RANKING</a><a href="/combo-community">COMUNIDADE</a><a href="/recompensas-criador">INVENTÁRIO</a></div></header>
  <section className="creator-missions-hero"><div className="eyebrow">LOOTIX CREATOR NETWORK / MISSÕES SEMANAIS</div><h1>CREATOR <span>MISSIONS.</span></h1><p>Transforme criatividade em conquistas. Complete objetivos reais da comunidade e acompanhe sua evolução como criador.</p><div className="creator-missions-meta"><span>◷ SEMANA {dateRange}</span><span>✦ @{username}</span></div><div className="creator-missions-overview"><div><b>{completed}/{missions.length}</b><small>MISSÕES CONCLUÍDAS</small></div><div><b>{stats.posts}</b><small>COMBOS PUBLICADOS</small></div><div><b>{stats.likes}</b><small>CURTIDAS RECEBIDAS</small></div><div><b>{stats.followers}</b><small>NOVOS SEGUIDORES</small></div></div></section>
  {error&&<div className="social-alert">{error}</div>}{notice&&<div className="social-notice">{notice}</div>}
  <section className="creator-missions-section"><div className="creator-missions-heading"><div><div className="eyebrow">SEUS OBJETIVOS</div><h2>MISSÕES DA <span>SEMANA.</span></h2></div><a href="/skin-lab">CRIAR COMBO ↗</a></div><div className="creator-missions-grid">{missions.map(m=>{const value=progress(m.kind);const done=value>=m.goal;const percent=Math.min(100,Math.round(value/m.goal*100));return <article className={"creator-mission-card "+(done?"is-complete":"")} key={m.id}><div className="creator-mission-top"><span className="creator-mission-icon">{m.icon}</span><span className={done?"creator-mission-status done":"creator-mission-status"}>{done?"✓ CONCLUÍDA":"EM ANDAMENTO"}</span></div><h3>{m.title}</h3><p>{m.description}</p><div className="creator-mission-progress"><div><span>PROGRESSO</span><b>{Math.min(value,m.goal)} / {m.goal}</b></div><div className="creator-mission-track"><i style={{width:percent+"%"}}/></div></div><div className="creator-mission-reward"><small>RECOMPENSA LOOTIX</small><b>{m.reward}</b></div><button className="creator-mission-claim" disabled={!done||claimed(m.id)||claiming===m.id} onClick={()=>claim(m.id)}>{claimed(m.id)?"✓ RESGATADA":claiming===m.id?"RESGATANDO...":done?"RESGATAR RECOMPENSA":"CONCLUA PARA RESGATAR"}</button></article>})}</div></section>
  <section className="creator-missions-foot"><div><span>✦</span><div><b>SEU PRÓXIMO PASSO</b><p>Crie um combo no Skin Lab, publique na comunidade e convide outros jogadores para conhecer seu trabalho.</p></div></div><div className="creator-missions-links"><a href="/skin-lab">ABRIR SKIN LAB ↗</a><a href="/combo-community">VER COMUNIDADE ↗</a><a href="/ranking-criadores">VER RANKING ↗</a><a href="/recompensas-criador">MEU INVENTÁRIO ↗</a></div></section>
  <footer className="catalog-footer">LOOTIX CREATOR MISSIONS • Missões comunitárias não oficiais. Recompensas são títulos e emblemas conceituais da LOOTIX, sem vínculo com itens oficiais do Fortnite.</footer>
 </main>;
}
