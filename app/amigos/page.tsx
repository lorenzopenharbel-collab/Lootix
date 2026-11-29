"use client";

import { useCallback,useEffect,useMemo,useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Profile={user_id:string;username:string;display_name:string;avatar_url:string|null;bio?:string};
type Follow={id:string;follower_id:string;following_id:string;status:"pending"|"accepted"};
type Conversation={id:string;user_low_id:string;user_high_id:string};

export default function FriendsPage(){
 const router=useRouter();
 const [uid,setUid]=useState("");
 const [profiles,setProfiles]=useState<Profile[]>([]);
 const [follows,setFollows]=useState<Follow[]>([]);
 const [online,setOnline]=useState<string[]>([]);
 const [search,setSearch]=useState("");
 const [loading,setLoading]=useState(true);
 const [busy,setBusy]=useState("");
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 const map=useMemo(()=>Object.fromEntries(profiles.map(p=>[p.user_id,p])),[profiles]);
 const outgoing=follows.filter(f=>f.follower_id===uid);
 const incoming=follows.filter(f=>f.following_id===uid);
 const friendIds=outgoing.filter(f=>f.status==="accepted"&&incoming.some(x=>x.follower_id===f.following_id&&x.status==="accepted")).map(f=>f.following_id);
 const friends=friendIds.map(id=>map[id]).filter(Boolean);
 const requests=incoming.filter(f=>f.status==="pending");
 const sent=outgoing.filter(f=>f.status==="pending");
 const discover=profiles.filter(p=>p.user_id!==uid&&!friendIds.includes(p.user_id)&&!outgoing.some(f=>f.following_id===p.user_id)&&((p.display_name||"").toLowerCase().includes(search.toLowerCase())||(p.username||"").toLowerCase().includes(search.toLowerCase()))).slice(0,12);
 const load=useCallback(async(id:string)=>{
  const [{data:rels,error:relError},{data:people,error:peopleError}]=await Promise.all([
   supabase.from("social_follows").select("id,follower_id,following_id,status").or("follower_id.eq."+id+",following_id.eq."+id),
   supabase.from("user_profiles").select("user_id,username,display_name,avatar_url,bio").eq("is_public",true).neq("user_id",id).order("display_name").limit(200)
  ]);
  if(relError||peopleError){setError("Não foi possível carregar sua rede de amigos.");return;}
  const rel=(rels||[]) as Follow[];
  const ids=[...new Set([...rel.map(f=>f.follower_id),...rel.map(f=>f.following_id)])].filter(x=>x!==id);
  const extras=ids.length?await supabase.from("user_profiles").select("user_id,username,display_name,avatar_url,bio").in("user_id",ids):{data:[] as Profile[]};
  const all=[...(people||[]) as Profile[],...(extras.data||[]) as Profile[]];
  setProfiles([...new Map(all.map(p=>[p.user_id,p])).values()]);
  setFollows(rel);
 },[]);
 useEffect(()=>{let alive=true;async function init(){const {data:{user}}=await supabase.auth.getUser();if(!user){router.replace("/conta");return;}if(!alive)return;setUid(user.id);await load(user.id);if(alive)setLoading(false);}init();return()=>{alive=false};},[router,load]);
 useEffect(()=>{
  if(!uid)return;
  const channel=supabase.channel("lootix-presence-global",{config:{presence:{key:uid}}});
  channel.on("presence",{event:"sync"},()=>{const state=channel.presenceState<Record<string,unknown>>();setOnline(Object.keys(state));})
   .subscribe(async status=>{if(status==="SUBSCRIBED")await channel.track({user_id:uid,online_at:new Date().toISOString()});});
  return()=>{supabase.removeChannel(channel);};
 },[uid]);
 async function follow(profile:Profile){setBusy(profile.user_id);setError("");const {error:e}=await supabase.from("social_follows").insert({follower_id:uid,following_id:profile.user_id,status:"accepted"});if(e)setError(e.code==="23505"?"Você já segue este jogador.":"Não foi possível adicionar este amigo.");else{setNotice("@"+profile.username+" foi adicionado à sua lista de seguindo. Para virar amigo, ele também precisa seguir você.");await load(uid);}setBusy("");}
 async function respond(f:Follow,accept:boolean){setBusy(f.id);const result=accept?await supabase.from("social_follows").update({status:"accepted"}).eq("id",f.id):await supabase.from("social_follows").delete().eq("id",f.id);if(result.error)setError("Não foi possível responder ao pedido.");else{setNotice(accept?"Solicitação aceita!":"Solicitação recusada.");await load(uid);}setBusy("");}
 async function message(profile:Profile){setBusy(profile.user_id);const [low,high]=[uid,profile.user_id].sort();const {data:existing}=await supabase.from("social_conversations").select("id").eq("user_low_id",low).eq("user_high_id",high).maybeSingle();if(existing){router.push("/mensagens?conversation="+existing.id);return;}const {data,error:e}=await supabase.from("social_conversations").insert({user_low_id:low,user_high_id:high}).select("id").single();if(error||!data){setError("Não foi possível iniciar a conversa. O perfil precisa estar público.");setBusy("");return;}router.push("/mensagens?conversation="+data.id);}
 const avatar=(p:Profile)=><span className="friends-avatar">{p.avatar_url?<img src={p.avatar_url} alt=""/>:"🎮"}</span>;
 const name=(p:Profile)=>p.display_name||"@"+p.username;
 if(loading)return <main className="profile-page"><div className="catalog-state">CARREGANDO SUA REDE...</div></main>;
 return <main className="profile-page friends-page">
  <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/social">SOCIAL</a><a href="/mensagens">MENSAGENS</a><a href="/notificacoes">NOTIFICAÇÕES</a><a href="/perfil">MEU PERFIL</a></div></header>
  <section className="friends-hero"><div className="eyebrow">SUA SQUAD COMEÇA AQUI</div><h1>LOOTIX <span>FRIENDS.</span></h1><p>Encontre seus parceiros, acompanhe quem está online e entre em contato em poucos cliques.</p><div className="friends-stats"><div><b>{friends.length}</b><small>AMIGOS MÚTUOS</small></div><div><b>{requests.length}</b><small>PEDIDOS RECEBIDOS</small></div><div><b>{online.length}</b><small>ONLINE AGORA</small></div></div></section>
  {error&&<div className="social-alert">{error}</div>}{notice&&<div className="social-notice">{notice}</div>}
  <div className="friends-content">
   <section className="friends-panel"><div className="friends-heading"><div><div className="eyebrow">CONEXÕES RECÍPROCAS</div><h2>MEUS AMIGOS</h2></div><span>{friends.length}</span></div>
    {friends.length?friends.map(p=><article className="friends-person" key={p.user_id}>{avatar(p)}<div className="friends-person-info"><b>{name(p)}</b><small>@{p.username}</small><em className={online.includes(p.user_id)?"is-online":"is-offline"}>{online.includes(p.user_id)?"● ONLINE":"○ OFFLINE"}</em></div><button onClick={()=>message(p)} disabled={busy===p.user_id}>💬 MENSAGEM</button><a href={"/jogador/"+p.username}>PERFIL ↗</a></article>):<div className="friends-empty">Ainda não há amizades mútuas. Siga jogadores e peça para seguirem você de volta!</div>}
   </section>
   <section className="friends-panel"><div className="friends-heading"><div><div className="eyebrow">AGUARDANDO SUA RESPOSTA</div><h2>SOLICITAÇÕES</h2></div><span>{requests.length}</span></div>
    {requests.length?requests.map(f=>{const p=map[f.follower_id];if(!p)return null;return <article className="friends-person" key={f.id}>{avatar(p)}<div className="friends-person-info"><b>{name(p)}</b><small>@{p.username}</small></div><button className="friends-accept" disabled={busy===f.id} onClick={()=>respond(f,true)}>ACEITAR</button><button className="friends-decline" disabled={busy===f.id} onClick={()=>respond(f,false)}>RECUSAR</button></article>}):<div className="friends-empty">Nenhuma solicitação pendente por enquanto.</div>}
    {sent.length>0&&<div className="friends-sent"><b>ENVIADAS ({sent.length})</b>{sent.map(f=><div key={f.id}>@{map[f.following_id]?.username||"jogador"} <span>AGUARDANDO</span></div>)}</div>}
   </section>
   <section className="friends-panel friends-discover-panel"><div className="friends-heading"><div><div className="eyebrow">AUMENTE SUA REDE</div><h2>ENCONTRAR JOGADORES</h2></div></div><input className="messages-search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar por nome ou @usuário..."/>
    {discover.map(p=><article className="friends-person" key={p.user_id}>{avatar(p)}<div className="friends-person-info"><b>{name(p)}</b><small>@{p.username}</small></div><button disabled={busy===p.user_id} onClick={()=>follow(p)}>{outgoing.some(f=>f.following_id===p.user_id)?"SEGUINDO":"＋ SEGUIR"}</button><a href={"/jogador/"+p.username}>PERFIL ↗</a></article>)}
    {!discover.length&&<div className="friends-empty">Nenhum jogador encontrado. Tente outra busca.</div>}
   </section>
  </div>
  <footer className="catalog-footer">LOOTIX FRIENDS • Amigos são conexões recíprocas. O status online aparece enquanto o jogador estiver com a área aberta.</footer>
 </main>;
}
