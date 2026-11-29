"use client";

import { useEffect,useMemo,useState } from "react";
import { useParams,useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Profile={user_id:string;username:string;display_name:string;bio:string|null;avatar_url:string|null;profile_theme?:string;banner_style?:string};
type Post={id:string;user_id:string;body:string;created_at:string};
type Like={id:string;post_id:string;user_id:string};
type Cosmetic={id:string;name:string;images?:{featured?:string;icon?:string;smallIcon?:string}};
type Combo={name:string;items:Record<string,string>};
type EquippedReward={reward_kind:string;reward_id:string};
const creatorRewardNames:Record<string,string>={creator_in_action:"Criador em Ação",community_inspiration:"Inspiração",rising_creator:"Em Ascensão",creator_active:"Criador Ativo"};
const creatorRewardIcons:Record<string,string>={creator_in_action:"🧩",community_inspiration:"✨",rising_creator:"🚀",creator_active:"🎨"};
const marker="〔LOOTIX COMBO〕";
const slots=[{id:"outfit",label:"SKIN",icon:"🧍"},{id:"backpack",label:"ACESSÓRIO",icon:"🎒"},{id:"pickaxe",label:"PICARETA",icon:"⛏️"},{id:"glider",label:"ASA-DELTA",icon:"🪂"},{id:"emote",label:"EMOTE",icon:"🕺"},{id:"wrap",label:"ENVELOPAMENTO",icon:"🎯"}];
function decode(body:string):Combo|null{try{if(!body.startsWith(marker))return null;const value=JSON.parse(body.slice(marker.length).trim());if(typeof value.name!=="string"||!value.items||typeof value.items!=="object")return null;return value as Combo;}catch{return null;}}
function image(item:Cosmetic){return item.images?.featured||item.images?.icon||item.images?.smallIcon||"";}
export default function CreatorProfilePage(){
 const params=useParams<{username:string}>();const router=useRouter();const username=decodeURIComponent(params.username||"").toLowerCase();
 const [profile,setProfile]=useState<Profile|null>(null);const [posts,setPosts]=useState<Post[]>([]);const [equippedRewards,setEquippedRewards]=useState<EquippedReward[]>([]);const [likes,setLikes]=useState<Like[]>([]);const [catalog,setCatalog]=useState<Record<string,Cosmetic>>({});
 const [uid,setUid]=useState("");const [following,setFollowing]=useState(false);const [followers,setFollowers]=useState(0);const [loading,setLoading]=useState(true);const [busy,setBusy]=useState(false);const [message,setMessage]=useState("");const [notFound,setNotFound]=useState(false);const [tab,setTab]=useState("TODOS");
 useEffect(()=>{let active=true;async function load(){
  const [{data:userData},{data:person},{data:cosmeticPayload}]=await Promise.all([
   supabase.auth.getUser(),
   supabase.from("user_profiles").select("user_id,username,display_name,bio,avatar_url,profile_theme,banner_style").eq("username",username).eq("is_public",true).maybeSingle(),
   fetch("/api/cosmetics").then(r=>r.ok?r.json():null).catch(()=>null)
  ]);
  if(!active)return;const userId=userData.user?.id||"";setUid(userId);
  if(!person){setNotFound(true);setLoading(false);return;}
  setProfile(person as Profile);
  const [{data:comboRows},{data:followersRows},{data:followingRows},{data:equippedRows}] = await Promise.all([
   supabase.from("social_posts").select("id,user_id,body,created_at").eq("user_id",person.user_id).like("body",marker+"%").order("created_at",{ascending:false}).limit(100),
   supabase.from("social_follows").select("id").eq("following_id",person.user_id).eq("status","accepted"),
   userId?supabase.from("social_follows").select("id").eq("follower_id",userId).eq("following_id",person.user_id).eq("status","accepted").limit(1):Promise.resolve({data:[]}),
   supabase.from("user_equipped_rewards").select("reward_kind,reward_id").eq("user_id",person.user_id)
  ]);
  if(!active)return;const comboPosts=(comboRows||[]) as Post[];setPosts(comboPosts);setEquippedRewards((equippedRows||[]) as EquippedReward[]);setFollowers(followersRows?.length||0);setFollowing(!!followingRows?.length);
  const ids=comboPosts.map(p=>p.id);
  if(ids.length){const {data:likeRows}=await supabase.from("social_post_likes").select("id,post_id,user_id").in("post_id",ids);if(active)setLikes((likeRows||[]) as Like[]);}
  const map:Record<string,Cosmetic>={};((cosmeticPayload?.data||[]) as Cosmetic[]).forEach(item=>map[item.id]=item);setCatalog(map);setLoading(false);
 }load();return()=>{active=false};},[username]);
 const combos=useMemo(()=>posts.map(post=>({post,combo:decode(post.body)!})).filter(row=>row.combo),[posts]);
 const sorted=useMemo(()=>{const rows=[...combos];if(tab==="MAIS CURTIDOS")rows.sort((a,b)=>likes.filter(l=>l.post_id===b.post.id).length-likes.filter(l=>l.post_id===a.post.id).length);return rows;},[combos,likes,tab]);
 const totalLikes=likes.length;const creatorXp=posts.length*100+totalLikes*10+followers*25;const creatorLevel=Math.floor(creatorXp/500)+1;const xpInLevel=creatorXp%500;const creatorRank=creatorLevel>=20?"LENDÁRIO":creatorLevel>=12?"MESTRE":creatorLevel>=7?"ESPECIALISTA":creatorLevel>=3?"PROMESSA":"RECRUTA";const milestones=[{icon:"🌱",title:"PRIMEIRA CRIAÇÃO",ok:posts.length>=1},{icon:"🧩",title:"CRIADOR ATIVO",ok:posts.length>=5},{icon:"🔥",title:"INSPIRAÇÃO DA ILHA",ok:posts.length>=10},{icon:"👑",title:"CREATOR ELITE",ok:posts.length>=25}];const earned=milestones.filter(m=>m.ok).length;
 async function toggleFollow(){if(!profile)return;if(!uid){router.push("/conta");return;}setBusy(true);setMessage("");if(following){const {error}=await supabase.from("social_follows").delete().eq("follower_id",uid).eq("following_id",profile.user_id);if(error)setMessage("Não foi possível deixar de seguir.");else{setFollowing(false);setFollowers(v=>Math.max(0,v-1));}}else{const {error}=await supabase.from("social_follows").insert({follower_id:uid,following_id:profile.user_id,status:"accepted"});if(error)setMessage("Não foi possível seguir este criador.");else{setFollowing(true);setFollowers(v=>v+1);}}setBusy(false);}
 async function share(){const url=window.location.href;try{if(navigator.share)await navigator.share({title:(profile?.display_name||username)+" • LOOTIX CREATOR",url});else{await navigator.clipboard.writeText(url);setMessage("Link do perfil copiado!");}}catch(e){if(e instanceof Error&&e.name!=="AbortError")setMessage("Não foi possível compartilhar automaticamente.");}}
 if(loading)return <main className="profile-page"><div className="catalog-state">CARREGANDO CREATOR PROFILE...</div></main>;
 if(notFound||!profile)return <main className="profile-page"><header className="catalog-nav"><a className="brand" href="/">LOOTIX</a></header><section className="profile-settings"><h1>CRIADOR <span>NÃO ENCONTRADO.</span></h1><p>Este perfil não existe ou está privado.</p><a href="/discover">VOLTAR AO DISCOVER ↗</a></section></main>;
 return <main className="profile-page creator-profile-page">
  <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/discover">DISCOVER</a><a href="/combo-community">COMBO COMMUNITY</a><a href="/creator-hub">CREATOR HUB</a><a href="/creator-awards">AWARDS</a><a href="/creator-events">EVENTS</a>{uid===profile?.user_id&&<a href="/recompensas-criador">MEU INVENTÁRIO</a>}</div></header>
  <section className={"creator-profile-hero profile-theme-"+(profile.profile_theme||"classic")+" profile-banner-"+(profile.banner_style||"kevin")}><div className="creator-profile-avatar">{profile.avatar_url?<img src={profile.avatar_url} alt=""/>:"🎮"}</div><div className="creator-profile-identity"><div className="eyebrow">LOOTIX CREATOR NETWORK</div><h1>{profile.display_name||profile.username}</h1><p>@{profile.username}</p>{profile.bio&&<div className="creator-profile-bio">{profile.bio}</div>}{equippedRewards.filter(r=>r.reward_kind==="TÍTULO").map(r=><div className="creator-equipped-title" key={r.reward_id}>✦ {creatorRewardNames[r.reward_id]||r.reward_id}</div>)}<div className="creator-profile-tags"><span>✦ CRIADOR DA COMUNIDADE</span>{posts.length>=5&&<span>🔥 CRIADOR ATIVO</span>}{posts.length>=25&&<span>👑 CREATOR ELITE</span>}{equippedRewards.filter(r=>r.reward_kind==="EMBLEMA").map(r=><span className="creator-equipped-emblem" key={r.reward_id}>{creatorRewardIcons[r.reward_id]||"✦"} {creatorRewardNames[r.reward_id]||r.reward_id}</span>)}</div></div><div className="creator-profile-actions"><button onClick={toggleFollow} disabled={busy||uid===profile.user_id}>{uid===profile.user_id?"SEU PERFIL":following?"✓ SEGUINDO":busy?"AGUARDE...":"＋ SEGUIR CRIADOR"}</button><button onClick={share}>COMPARTILHAR ↗</button></div></section>
  {message&&<div className="social-notice">{message}</div>}
  <section className="creator-passport"><div className="creator-passport-top"><span>LOOTIX / CREATOR PASSPORT</span><b>#{String(creatorLevel).padStart(3,"0")}</b></div><div className="creator-passport-main"><div className="creator-passport-avatar">{profile.avatar_url?<img src={profile.avatar_url} alt=""/>:"🎮"}</div><div className="creator-passport-identity"><small>IDENTIDADE DE CRIADOR</small><h2>{profile.display_name||profile.username}</h2><span>@{profile.username}</span><b>{creatorRank}</b></div><div className="creator-passport-level"><small>NÍVEL</small><strong>{creatorLevel}</strong><span>{creatorXp.toLocaleString("pt-BR")} XP</span></div></div><div className="creator-passport-progress"><div><span>PROGRESSO PARA O NÍVEL {creatorLevel+1}</span><b>{xpInLevel}/500 XP</b></div><i><span style={{width:(xpInLevel/500*100)+"%"}}/></i></div><div className="creator-passport-bottom"><span>✦ {posts.length} COMBOS</span><span>♥ {totalLikes} CURTIDAS</span><span>♟ {followers} SEGUIDORES</span><button onClick={share}>COMPARTILHAR CARTÃO ↗</button></div></section>
  <section className="creator-profile-stats"><div><b>{posts.length}</b><span>COMBOS PUBLICADOS</span></div><div><b>{totalLikes.toLocaleString("pt-BR")}</b><span>CURTIDAS RECEBIDAS</span></div><div><b>{followers.toLocaleString("pt-BR")}</b><span>SEGUIDORES</span></div><div><b>{earned}/4</b><span>MARCOS DESBLOQUEADOS</span></div></section>
  <section className="creator-profile-milestones"><div className="eyebrow">JORNADA DO CRIADOR</div><h2>CONQUISTAS <span>DE CRIAÇÃO.</span></h2><div className="creator-milestone-grid">{milestones.map(m=><div className={m.ok?"earned":""} key={m.title}><span>{m.ok?m.icon:"🔒"}</span><b>{m.title}</b></div>)}</div></section>
  <section className="creator-profile-gallery"><div className="creator-gallery-heading"><div><div className="eyebrow">PORTFÓLIO DA COMUNIDADE</div><h2>CRIAÇÕES <span>PUBLICADAS.</span></h2></div><div className="creator-gallery-tabs"><button className={tab==="TODOS"?"active":""} onClick={()=>setTab("TODOS")}>RECENTES</button><button className={tab==="MAIS CURTIDOS"?"active":""} onClick={()=>setTab("MAIS CURTIDOS")}>MAIS CURTIDOS</button></div></div>
  {sorted.length?<div className="creator-combo-grid">{sorted.map(({post,combo})=><article className="creator-combo-card" key={post.id}><div className="creator-combo-card-heading"><b>{combo.name}</b><span>♥ {likes.filter(l=>l.post_id===post.id).length}</span></div><div className="creator-combo-items">{slots.map(slot=>{const item=combo.items[slot.id]?catalog[combo.items[slot.id]]:null;return <div key={slot.id}><small>{slot.icon} {slot.label}</small><div>{item&&image(item)?<img src={image(item)} alt={item.name} loading="lazy"/>:"—"}</div><b>{item?.name||"NÃO DEFINIDO"}</b></div>})}</div><div className="creator-combo-footer"><span>{new Date(post.created_at).toLocaleDateString("pt-BR")}</span><a href="/combo-community">VER NA COMUNIDADE ↗</a></div></article>)}</div>:<div className="creator-profile-empty"><span>🧩</span><h3>AINDA NÃO HÁ COMBOS PUBLICADOS.</h3><p>Este criador ainda não compartilhou uma combinação com a comunidade.</p></div>}
  </section><footer className="catalog-footer">LOOTIX CREATOR PROFILE • Criatividade feita por jogadores. Projeto independente de fãs.</footer>
 </main>;
}
