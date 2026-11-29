"use client";

import {useEffect,useMemo,useState} from "react";
import {supabase} from "@/lib/supabase";
type Profile={user_id:string;username:string;display_name:string;avatar_url:string|null;bio:string|null};
type Post={id:string;user_id:string;created_at:string};
type Follow={following_id:string};
type Like={post_id:string};
type Creator=Profile&{combos:number;likes:number;followers:number;points:number;lastPost:number};
const marker="〔LOOTIX COMBO〕";
function rankName(points:number){if(points>=1000)return"ELITE";if(points>=500)return"DIAMANTE";if(points>=250)return"OURO";if(points>=100)return"PRATA";return"BRONZE";}
export default function CreatorHallOfFamePage(){
 const [rows,setRows]=useState<Creator[]>([]);const [loading,setLoading]=useState(true);const [error,setError]=useState("");const [query,setQuery]=useState("");const [sort,setSort]=useState("POINTS");
 useEffect(()=>{let active=true;async function load(){
  const [{data:people,error:pErr},{data:posts,error:postErr},{data:follows,error:fErr}]=await Promise.all([
   supabase.from("user_profiles").select("user_id,username,display_name,avatar_url,bio").eq("is_public",true).limit(1000),
   supabase.from("social_posts").select("id,user_id,created_at").like("body",marker+"%").order("created_at",{ascending:false}).limit(10000),
   supabase.from("social_follows").select("following_id").eq("status","accepted").limit(20000)
  ]);
  if(!active)return;if(pErr||postErr||fErr){setError("Não foi possível carregar os registros públicos agora.");setLoading(false);return;}
  const postRows=(posts||[]) as Post[];const ids=postRows.map(p=>p.id);let likeRows:Like[]=[];
  for(let i=0;i<ids.length;i+=500){const batch=ids.slice(i,i+500);if(!batch.length)continue;const {data,error:e}=await supabase.from("social_post_likes").select("post_id").in("post_id",batch).limit(20000);if(e){setError("Os registros de curtidas não puderam ser consultados.");setLoading(false);return;}likeRows=likeRows.concat((data||[]) as Like[]);}
  if(!active)return;
  const owner:Record<string,string>={},combos:Record<string,number>={},likes:Record<string,number>={},followers:Record<string,number>={},last:Record<string,number>={};
  postRows.forEach(p=>{owner[p.id]=p.user_id;combos[p.user_id]=(combos[p.user_id]||0)+1;last[p.user_id]=Math.max(last[p.user_id]||0,new Date(p.created_at).getTime());});
  likeRows.forEach(l=>{const id=owner[l.post_id];if(id)likes[id]=(likes[id]||0)+1;});
  ((follows||[]) as Follow[]).forEach(f=>followers[f.following_id]=(followers[f.following_id]||0)+1);
  const result=((people||[]) as Profile[]).map(p=>{const c=combos[p.user_id]||0,l=likes[p.user_id]||0,f=followers[p.user_id]||0;return{...p,combos:c,likes:l,followers:f,points:c*20+l*5+f*2,lastPost:last[p.user_id]||0};}).filter(p=>p.combos>0).sort((a,b)=>b.points-a.points||b.combos-a.combos||a.username.localeCompare(b.username));
  setRows(result);setLoading(false);
 }load();return()=>{active=false};},[]);
 const visible=useMemo(()=>{const term=query.trim().toLocaleLowerCase("pt-BR");return [...rows].filter(r=>(r.username+" "+r.display_name).toLocaleLowerCase("pt-BR").includes(term)).sort((a,b)=>sort==="COMBOS"?b.combos-a.combos:sort==="LIKES"?b.likes-a.likes:sort==="FOLLOWERS"?b.followers-a.followers:b.points-a.points);},[rows,query,sort]);
 const records=useMemo(()=>[
  {title:"MESTRE DOS COMBOS",emoji:"🧩",key:"combos" as const,unit:"COMBOS PUBLICADOS",desc:"Maior volume de criações compartilhadas."},
  {title:"FAVORITO DA COMUNIDADE",emoji:"💚",key:"likes" as const,unit:"CURTIDAS RECEBIDAS",desc:"Mais curtidas acumuladas em combos."},
  {title:"ÍDOLO DA ILHA",emoji:"🌟",key:"followers" as const,unit:"SEGUIDORES",desc:"Maior comunidade de seguidores aceitos."},
  {title:"LENDÁRIO LOOTIX",emoji:"👑",key:"points" as const,unit:"PONTOS DE LEGADO",desc:"Maior pontuação histórica combinada."}
 ].map(r=>({...r,leader:[...rows].sort((a,b)=>b[r.key]-a[r.key])[0]||null})),[rows]);
 return <main className="profile-page creator-hof-page">
  <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/ranking-criadores">RANKING</a><a href="/creator-awards">AWARDS</a><a href="/temporadas-criador">SEASONS</a><a href="/creator-events">EVENTS</a></div></header>
  <section className="creator-hof-hero"><div className="eyebrow">LOOTIX CREATOR NETWORK / REGISTRO HISTÓRICO</div><div className="creator-hof-seal">🏛️</div><div className="creator-hof-kicker">THE LEGENDS NEVER FADE</div><h1>HALL OF <span>FAME.</span></h1><p>Um lugar para reconhecer quem constrói a comunidade LOOTIX. Registros calculados a partir de combos, curtidas e seguidores públicos.</p><div className="creator-hof-stats"><div><b>{rows.length}</b><span>CRIADORES REGISTRADOS</span></div><div><b>{rows.reduce((n,r)=>n+r.combos,0).toLocaleString("pt-BR")}</b><span>COMBOS NO ACERVO</span></div><div><b>{rows.reduce((n,r)=>n+r.likes,0).toLocaleString("pt-BR")}</b><span>CURTIDAS CONTABILIZADAS</span></div></div></section>
  <section className="creator-hof-records"><div className="eyebrow">OS RECORDES DA COMUNIDADE</div><h2>OS NOMES QUE <span>FIZERAM HISTÓRIA.</span></h2>{loading?<div className="catalog-state">CONSULTANDO O ACERVO...</div>:error?<div className="catalog-state">{error}</div>:<div className="creator-hof-record-grid">{records.map(r=><article className="creator-hof-record" key={r.key}><div className="creator-hof-record-icon">{r.emoji}</div><small>RECORDISTA ATUAL</small><h3>{r.title}</h3><p>{r.desc}</p>{r.leader?<a href={"/criador/"+r.leader.username} className="creator-hof-record-leader"><span>{r.leader.avatar_url?<img src={r.leader.avatar_url} alt=""/>:"🎮"}</span><b>{r.leader.display_name||r.leader.username}<small>@{r.leader.username}</small></b><strong>{r.leader[r.key].toLocaleString("pt-BR")}<small>{r.unit}</small></strong></a>:<div className="creator-hof-empty">Aguardando o primeiro registro.</div>}</article>)}</div>}</section>
  <section className="creator-hof-board"><div className="creator-hof-board-heading"><div><div className="eyebrow">LEGADO EM CONSTRUÇÃO</div><h2>LOOTIX <span>LEGENDS.</span></h2><p>Classificação histórica dos criadores públicos. Os números são atualizados ao carregar a página.</p></div><a href="/skin-lab">ENTRAR PARA O HALL ↗</a></div>
   <div className="creator-hof-tools"><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar criador ou @username..."/><select value={sort} onChange={e=>setSort(e.target.value)}><option value="POINTS">MAIS PONTOS</option><option value="COMBOS">MAIS COMBOS</option><option value="LIKES">MAIS CURTIDAS</option><option value="FOLLOWERS">MAIS SEGUIDORES</option></select></div>
   {loading?<div className="catalog-state">MONTANDO O HALL DA FAMA...</div>:error?<div className="catalog-state">{error}</div>:visible.length===0?<div className="creator-hof-empty-state"><span>🏛️</span><h3>SEU NOME PODE ESTAR AQUI.</h3><p>Publique um combo para começar a construir seu legado.</p><a href="/skin-lab">CRIAR COMBO ↗</a></div>:<div className="creator-hof-list">{visible.slice(0,100).map((r,i)=><a className="creator-hof-row" href={"/criador/"+r.username} key={r.user_id}><b className="creator-hof-position">{i<3?["🥇","🥈","🥉"][i]:String(i+1).padStart(2,"0")}</b><span className="creator-hof-avatar">{r.avatar_url?<img src={r.avatar_url} alt=""/>:"🎮"}</span><span className="creator-hof-name"><b>{r.display_name||r.username}</b><small>@{r.username} • {rankName(r.points)}</small></span><span className="creator-hof-metric"><b>{r.combos}</b><small>COMBOS</small></span><span className="creator-hof-metric"><b>{r.likes}</b><small>CURTIDAS</small></span><span className="creator-hof-metric"><b>{r.followers}</b><small>SEGUIDORES</small></span><strong className="creator-hof-points">{r.points.toLocaleString("pt-BR")} <small>PTS</small></strong><span className="creator-hof-open">VER PERFIL ↗</span></a>)}</div>}
  </section>
  <section className="creator-hof-archive"><div><div className="eyebrow">A HISTÓRIA CONTINUA</div><h2>SEU PRÓXIMO <span>CAPÍTULO.</span></h2><p>Os campeões oficiais de cada ciclo serão preservados no arquivo de temporadas quando os períodos forem encerrados.</p></div><div className="creator-hof-archive-links"><a href="/temporadas-criador">🏆 CREATOR SEASONS ↗</a><a href="/creator-awards">✦ CREATOR AWARDS ↗</a><a href="/creator-events">🎨 CREATOR EVENTS ↗</a></div></section>
  <footer className="catalog-footer">LOOTIX HALL OF FAME • Registros comunitários independentes. Não afiliado, patrocinado ou endossado pela Epic Games.</footer>
 </main>;
}
