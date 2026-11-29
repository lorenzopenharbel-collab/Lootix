"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Post={id:string;user_id:string;body:string;created_at:string};
type Profile={user_id:string;username:string;display_name:string;avatar_url:string|null};
const kinds=[{id:"GUIA",label:"GUIA",icon:"📘"},{id:"DICA",label:"DICA",icon:"💡"},{id:"ESTRATÉGIA",label:"ESTRATÉGIA",icon:"🎯"},{id:"COMBO",label:"COMBO DE SKIN",icon:"👕"},{id:"POUSO",label:"LOCAL DE POUSO",icon:"🗺️"}];
const marker=(kind:string)=>"〔LOOTIX "+kind+"〕";
function readKind(body:string){return kinds.find(k=>body.startsWith(marker(k.id)))||null;}
function cleanBody(body:string){const kind=readKind(body);return kind?body.slice(marker(kind.id).length).trim():body;}

export default function CreatorHubPage(){
 const router=useRouter();
 const [uid,setUid]=useState("");
 const [posts,setPosts]=useState<Post[]>([]);
 const [profiles,setProfiles]=useState<Record<string,Profile>>({});
 const [kind,setKind]=useState("GUIA");
 const [filter,setFilter]=useState("TODOS");
 const [body,setBody]=useState("");
 const [loading,setLoading]=useState(true);
 const [posting,setPosting]=useState(false);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 async function load(){
  const {data:feed,error:feedError}=await supabase.from("social_posts").select("id,user_id,body,created_at").order("created_at",{ascending:false}).limit(150);
  if(feedError){setError("Não foi possível carregar as publicações dos criadores.");setLoading(false);return;}
  const creatorPosts=((feed||[]) as Post[]).filter(p=>readKind(p.body));
  setPosts(creatorPosts);
  const ids=[...new Set(creatorPosts.map(p=>p.user_id))];
  const {data:people}=ids.length?await supabase.from("user_profiles").select("user_id,username,display_name,avatar_url").in("user_id",ids):{data:[] as Profile[]};
  const map:Record<string,Profile>={};((people||[]) as Profile[]).forEach(p=>map[p.user_id]=p);setProfiles(map);setLoading(false);
 }
 useEffect(()=>{let active=true;async function init(){const {data:{user}}=await supabase.auth.getUser();if(!user){router.replace("/conta");return;}if(!active)return;setUid(user.id);await load();}init();return()=>{active=false};},[router]);
 const visible=useMemo(()=>posts.filter(p=>filter==="TODOS"||readKind(p.body)?.id===filter),[posts,filter]);
 async function publish(event:FormEvent<HTMLFormElement>){
  event.preventDefault();const text=body.trim();if(!text)return;
  setPosting(true);setError("");setNotice("");
  const {error:e}=await supabase.from("social_posts").insert({user_id:uid,body:marker(kind)+" "+text});
  if(e)setError("Não foi possível publicar. Confira se seu perfil está configurado.");
  else{setBody("");setNotice("Sua publicação já está no Creator Hub!");await load();}
  setPosting(false);
 }
 async function remove(post:Post){
  if(post.user_id!==uid)return;
  const {error:e}=await supabase.from("social_posts").delete().eq("id",post.id);
  if(e)setError("Não foi possível excluir a publicação.");else{setNotice("Publicação removida.");await load();}
 }
 const profile=(id:string)=>profiles[id];
 const date=(value:string)=>new Date(value).toLocaleDateString("pt-BR",{day:"2-digit",month:"short",year:"numeric"});
 if(loading)return <main className="profile-page"><div className="catalog-state">CARREGANDO CREATOR HUB...</div></main>;
 return <main className="profile-page creator-page">
  <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/discover">DESCOBRIR</a><a href="/social">SOCIAL</a><a href="/cosmeticos">COSMÉTICOS</a><a href="/perfil">MEU PERFIL</a></div></header>
  <section className="creator-hero"><div className="creator-hero-art"><span>✦</span><b>CREATE<br/>YOUR<br/><i>LEGACY.</i></b><small>LOOTIX COMMUNITY STUDIO</small></div><div className="creator-hero-copy"><div className="eyebrow">IDEIAS DA COMUNIDADE • CRIADAS POR JOGADORES</div><h1>LOOTIX <span>CREATOR HUB.</span></h1><p>Compartilhe suas melhores dicas, estratégias, combinações de cosméticos e locais de pouso. Sua próxima descoberta pode ajudar milhares de jogadores.</p><a href="#publicar" className="creator-cta">PUBLICAR CONTEÚDO ↗</a></div></section>
  <section className="creator-type-strip">{kinds.map(k=><button key={k.id} onClick={()=>setFilter(k.id)} className={filter===k.id?"active":""}><span>{k.icon}</span><b>{k.label}</b></button>)}</section>
  {error&&<div className="social-alert">{error}</div>}{notice&&<div className="social-notice">{notice}</div>}
  <div className="creator-layout">
   <section className="creator-feed-area"><div className="creator-section-heading"><div><div className="eyebrow">INSPIRAÇÃO FEITA POR FÃS</div><h2>IDEIAS DA <span>ILHA.</span></h2></div><span>{visible.length} PUBLICAÇÕES</span></div>
    <div className="creator-filters"><button className={filter==="TODOS"?"active":""} onClick={()=>setFilter("TODOS")}>TODOS</button>{kinds.map(k=><button key={k.id} className={filter===k.id?"active":""} onClick={()=>setFilter(k.id)}>{k.label}</button>)}</div>
    {visible.length?<div className="creator-post-grid">{visible.map(post=>{const k=readKind(post.body)!;const p=profile(post.user_id);return <article className="creator-post-card" key={post.id}><div className="creator-post-top"><span>{k.icon} {k.label}</span><small>{date(post.created_at)}</small></div><p>{cleanBody(post.body)}</p><div className="creator-post-author"><a href={p?.username?"/jogador/"+p.username:"/discover"} className="creator-mini-avatar">{p?.avatar_url?<img src={p.avatar_url} alt=""/>:"🎮"}</a><div><b>{p?.display_name||"Jogador LOOTIX"}</b><small>@{p?.username||"jogador"}</small></div>{post.user_id===uid&&<button onClick={()=>remove(post)}>EXCLUIR</button>}</div></article>})}</div>:<div className="creator-empty"><span>✦</span><h3>SEJA O PRIMEIRO CRIADOR.</h3><p>Ainda não há publicações nesta categoria. Compartilhe uma dica e inaugure o mural!</p></div>}
   </section>
   <aside className="creator-sidebar" id="publicar"><div className="eyebrow">SEU CONHECIMENTO VALE LOOT</div><h2>CRIE UMA <span>PUBLICAÇÃO.</span></h2><p>Escolha um formato, escreva sua ideia e compartilhe com a comunidade.</p><form onSubmit={publish}><label>TIPO DE CONTEÚDO</label><div className="creator-kind-options">{kinds.map(k=><button type="button" key={k.id} onClick={()=>setKind(k.id)} className={kind===k.id?"active":""}>{k.icon} {k.label}</button>)}</div><label htmlFor="creator-body">SUA PUBLICAÇÃO</label><textarea id="creator-body" value={body} onChange={e=>setBody(e.target.value.slice(0,500))} maxLength={500} placeholder="Ex.: Minha combinação favorita para a temporada é..." required/><div className="creator-compose-footer"><small>{body.length}/500</small><button type="submit" disabled={posting||!body.trim()}>{posting?"PUBLICANDO...":"PUBLICAR ↗"}</button></div></form><div className="creator-guidelines"><b>✦ DICAS PARA CRIAR</b><span>• Seja claro e útil.</span><span>• Não compartilhe dados pessoais.</span><span>• Respeite outros jogadores.</span><span>• Publique apenas conteúdo seu ou com créditos.</span></div></aside>
  </div>
  <footer className="catalog-footer">LOOTIX CREATOR HUB • Conteúdo criado pela comunidade. LOOTIX é um projeto independente e não é afiliado à Epic Games.</footer>
 </main>;
}
