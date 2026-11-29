"use client";

import { FormEvent,useEffect,useMemo,useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Post={id:string;user_id:string;body:string;created_at:string};
type Profile={user_id:string;username:string;display_name:string;avatar_url:string|null};
type Like={id:string;post_id:string;user_id:string};
type Comment={id:string;post_id:string;user_id:string;body:string;created_at:string};
type Cosmetic={id:string;name:string;type?:{value?:string};rarity?:{displayValue?:string;value?:string};images?:{featured?:string;icon?:string;smallIcon?:string}};
type Combo={name:string;items:Record<string,string>};
const marker="〔LOOTIX COMBO〕";
const slots=[{id:"outfit",label:"SKIN",icon:"🧍"},{id:"backpack",label:"ACESSÓRIO",icon:"🎒"},{id:"pickaxe",label:"PICARETA",icon:"⛏️"},{id:"glider",label:"ASA-DELTA",icon:"🪂"},{id:"emote",label:"EMOTE",icon:"🕺"},{id:"wrap",label:"ENVELOPAMENTO",icon:"🎯"}];
function decode(body:string):Combo|null{try{if(!body.startsWith(marker))return null;const value=JSON.parse(body.slice(marker.length).trim());if(!value||typeof value.name!=="string"||!value.items||typeof value.items!=="object")return null;return value as Combo;}catch{return null;}}
function image(item:Cosmetic){return item.images?.featured||item.images?.icon||item.images?.smallIcon||"";}
export default function ComboCommunityPage(){
 const router=useRouter();
 const [uid,setUid]=useState("");
 const [posts,setPosts]=useState<Post[]>([]);
 const [profiles,setProfiles]=useState<Record<string,Profile>>({});
 const [catalog,setCatalog]=useState<Record<string,Cosmetic>>({});
 const [likes,setLikes]=useState<Like[]>([]);
 const [comments,setComments]=useState<Comment[]>([]);
 const [drafts,setDrafts]=useState<Record<string,string>>({});
 const [commentOpen,setCommentOpen]=useState("");
 const [commentProfiles,setCommentProfiles]=useState<Record<string,Profile>>({});
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 const [filter,setFilter]=useState("RECENTES");
 const [busy,setBusy]=useState("");
 async function load(userId:string){
  const [{data:feed,error:feedError},{data:likeRows,error:likeError},{data:commentRows,error:commentError},{data:cosmeticPayload}] = await Promise.all([
   supabase.from("social_posts").select("id,user_id,body,created_at").order("created_at",{ascending:false}).limit(180),
   supabase.from("social_post_likes").select("id,post_id,user_id"),
   supabase.from("social_post_comments").select("id,post_id,user_id,body,created_at").order("created_at",{ascending:true}).limit(500),
   fetch("/api/cosmetics").then(r=>r.ok?r.json():null).catch(()=>null)
  ]);
  if(feedError||likeError||commentError)setError("Não foi possível carregar todas as interações da comunidade.");
  const comboPosts=((feed||[]) as Post[]).filter(p=>decode(p.body));
  setPosts(comboPosts);setLikes((likeRows||[]) as Like[]);setComments((commentRows||[]) as Comment[]);
  const map:Record<string,Cosmetic>={};((cosmeticPayload?.data||[]) as Cosmetic[]).forEach(item=>map[item.id]=item);setCatalog(map);
  const ids=[...new Set([...comboPosts.map(p=>p.user_id),...((commentRows||[]) as Comment[]).map(c=>c.user_id)])];
  const {data:people}=ids.length?await supabase.from("user_profiles").select("user_id,username,display_name,avatar_url").in("user_id",ids):{data:[] as Profile[]};
  const pmap:Record<string,Profile>={};((people||[]) as Profile[]).forEach(p=>pmap[p.user_id]=p);setProfiles(pmap);setCommentProfiles(pmap);
 }
 useEffect(()=>{let active=true;async function init(){const {data:{user}}=await supabase.auth.getUser();if(!user){router.replace("/conta");return;}if(!active)return;setUid(user.id);await load(user.id);if(active)setLoading(false);}init();return()=>{active=false};},[router]);
 const ranked=useMemo(()=>{const rows=posts.map(post=>({post,combo:decode(post.body)!}));if(filter==="CURTIDOS")return rows.sort((a,b)=>likes.filter(l=>l.post_id===b.post.id).length-likes.filter(l=>l.post_id===a.post.id).length);return rows;},[posts,filter,likes]);
 async function toggleLike(post:Post){setBusy(post.id);const current=likes.find(l=>l.post_id===post.id&&l.user_id===uid);if(current){const {error:e}=await supabase.from("social_post_likes").delete().eq("id",current.id);if(e)setError("Não foi possível remover a curtida.");else setLikes(rows=>rows.filter(l=>l.id!==current.id));}else{const {data,error:e}=await supabase.from("social_post_likes").insert({post_id:post.id,user_id:uid}).select("id,post_id,user_id").single();if(e)setError("Não foi possível curtir este combo.");else if(data)setLikes(rows=>[...rows,data as Like]);}setBusy("");}
 async function addComment(event:FormEvent<HTMLFormElement>,post:Post){event.preventDefault();const body=(drafts[post.id]||"").trim();if(!body)return;setBusy(post.id);const {data,error:e}=await supabase.from("social_post_comments").insert({post_id:post.id,user_id:uid,body}).select("id,post_id,user_id,body,created_at").single();if(e)setError("Não foi possível comentar.");else if(data){setComments(rows=>[...rows,data as Comment]);setDrafts(rows=>({...rows,[post.id]:""}));setNotice("Comentário publicado!");}setBusy("");}
 async function deletePost(post:Post){if(post.user_id!==uid)return;const {error:e}=await supabase.from("social_posts").delete().eq("id",post.id);if(e)setError("Não foi possível excluir o combo.");else{setPosts(rows=>rows.filter(p=>p.id!==post.id));setNotice("Combo removido da comunidade.");}}
 const date=(v:string)=>new Date(v).toLocaleDateString("pt-BR",{day:"2-digit",month:"short",year:"numeric"});
 if(loading)return <main className="profile-page"><div className="catalog-state">CARREGANDO COMBO COMMUNITY...</div></main>;
 return <main className="profile-page combo-community-page">
  <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/skin-lab">SKIN LAB</a><a href="/creator-hub">CREATOR HUB</a><a href="/discover">DESCOBRIR</a></div></header>
  <section className="combo-community-hero"><div className="eyebrow">LOOTIX COMMUNITY / CREATIVE SHOWCASE</div><h1>COMBO <span>COMMUNITY.</span></h1><p>Descubra combinações criadas por jogadores, curta suas favoritas e compartilhe suas próprias ideias com a comunidade.</p><a href="/skin-lab">CRIAR MEU COMBO ↗</a><div className="combo-community-stats"><b>{posts.length.toLocaleString("pt-BR")}<small>COMBOS PUBLICADOS</small></b><b>{likes.length.toLocaleString("pt-BR")}<small>CURTIDAS DA COMUNIDADE</small></b></div></section>
  {error&&<div className="social-alert">{error}</div>}{notice&&<div className="social-notice">{notice}</div>}
  <section className="combo-community-feed"><div className="combo-community-heading"><div><div className="eyebrow">FEITO POR JOGADORES</div><h2>VITRINE DA <span>COMUNIDADE.</span></h2></div><div className="combo-community-filters"><button className={filter==="RECENTES"?"active":""} onClick={()=>setFilter("RECENTES")}>RECENTES</button><button className={filter==="CURTIDOS"?"active":""} onClick={()=>setFilter("CURTIDOS")}>MAIS CURTIDOS</button></div></div>
  {ranked.length?<div className="combo-community-grid">{ranked.map(({post,combo})=>{const author=profiles[post.user_id];const postLikes=likes.filter(l=>l.post_id===post.id);const ownLike=postLikes.some(l=>l.user_id===uid);const postComments=comments.filter(c=>c.post_id===post.id);return <article className="combo-community-card" key={post.id}><div className="combo-community-card-top"><div className="combo-community-author"><a href={author?.username?"/criador/"+author.username:"/discover"}>{author?.avatar_url?<img src={author.avatar_url} alt=""/>:"🎮"}</a><div><b>{author?.display_name||"Jogador LOOTIX"}</b><small>@{author?.username||"jogador"} · {date(post.created_at)}</small></div></div>{post.user_id===uid&&<button className="combo-community-delete" onClick={()=>deletePost(post)}>EXCLUIR</button>}</div><h3>{combo.name}</h3><div className="combo-community-items">{slots.map(slot=>{const itemId=combo.items[slot.id];const item=itemId?catalog[itemId]:null;return <div className={"combo-community-item "+(item?"filled":"")} key={slot.id}><small>{slot.icon} {slot.label}</small><div>{item&&image(item)?<img src={image(item)} alt={item.name} loading="lazy"/>:<span>—</span>}</div><b>{item?.name||"NÃO DEFINIDO"}</b></div>})}</div><div className="combo-community-actions"><button className={ownLike?"liked":""} disabled={busy===post.id} onClick={()=>toggleLike(post)}>{ownLike?"♥ CURTIDO":"♡ CURTIR"} · {postLikes.length}</button><button onClick={()=>setCommentOpen(commentOpen===post.id?"":post.id)}>COMENTÁRIOS · {postComments.length}</button><button onClick={()=>router.push("/skin-lab?combo="+encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify({name:combo.name,...Object.fromEntries(slots.map(slot=>[slot.id,catalog[combo.items[slot.id]]||null]))}))))))}>REMIXAR ↗</button></div>{commentOpen===post.id&&<div className="combo-community-comments">{postComments.map(comment=><div className="combo-community-comment" key={comment.id}><b>{commentProfiles[comment.user_id]?.display_name||"Jogador"}:</b> {comment.body}</div>)}<form onSubmit={e=>addComment(e,post)}><input value={drafts[post.id]||""} onChange={e=>setDrafts(rows=>({...rows,[post.id]:e.target.value.slice(0,300)}))} maxLength={300} placeholder="Escreva um comentário..."/><button type="submit" disabled={busy===post.id||!(drafts[post.id]||"").trim()}>ENVIAR</button></form></div>}</article>})}</div>:<div className="creator-empty"><span>✦</span><h3>SEJA O PRIMEIRO A PUBLICAR UM COMBO.</h3><p>Monte sua combinação no Skin Lab e compartilhe com toda a comunidade.</p><a href="/skin-lab">ABRIR SKIN LAB ↗</a></div>}
  </section><footer className="catalog-footer">LOOTIX COMBO COMMUNITY · Combinações criadas por jogadores. Cosméticos e marcas pertencem aos respectivos titulares. Não afiliado à Epic Games.</footer>
 </main>;
}
