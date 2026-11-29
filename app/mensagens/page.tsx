"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Profile = { user_id: string; username: string; display_name: string; avatar_url: string | null };
type Conversation = { id: string; user_low_id: string; user_high_id: string; last_message_at: string };
type Message = { id: string; conversation_id: string; sender_id: string; body: string; created_at: string };

export default function MessagesPage() {
  const router = useRouter();

  const [userId,setUserId] = useState("");
  const [profiles,setProfiles] = useState<Profile[]>([]);
  const [conversations,setConversations] = useState<Conversation[]>([]);
  const [messages,setMessages] = useState<Message[]>([]);
  const [selected,setSelected] = useState("");
  const [draft,setDraft] = useState("");
  const [loading,setLoading] = useState(true);
  const [sending,setSending] = useState(false);
  const [error,setError] = useState("");
  const [search,setSearch] = useState("");

  const profileMap = useMemo(() => Object.fromEntries(profiles.map(p => [p.user_id,p])),[profiles]);
  const otherId = (c: Conversation) => c.user_low_id === userId ? c.user_high_id : c.user_low_id;
  const selectedConversation = conversations.find(c => c.id === selected);
  const selectedProfile = selectedConversation ? profileMap[otherId(selectedConversation)] : undefined;

  const loadConversations = useCallback(async (uid: string) => {
    const { data, error: queryError } = await supabase.from("social_conversations").select("id,user_low_id,user_high_id,last_message_at").or("user_low_id.eq."+uid+",user_high_id.eq."+uid).order("last_message_at",{ascending:false});
    if (queryError) { setError("Não foi possível carregar suas conversas."); return; }
    const rows = (data || []) as Conversation[];
    setConversations(rows);
    const ids = [...new Set(rows.map(c => c.user_low_id === uid ? c.user_high_id : c.user_low_id))];
    if (ids.length) {
      const { data: people } = await supabase.from("user_profiles").select("user_id,username,display_name,avatar_url").in("user_id",ids);
      setProfiles((people || []) as Profile[]);
    }
    setSelected(current => current && rows.some(c => c.id === current) ? current : rows[0]?.id || "");
  },[]);

  useEffect(() => {
    let active = true;
    async function init() {
      const requestedConversation = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("conversation") : null;
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.replace("/conta"); return; }
      if (!active) return;
      setUserId(user.id);
      const [{ data: people },{ data: rows, error: convError }] = await Promise.all([
        supabase.from("user_profiles").select("user_id,username,display_name,avatar_url").eq("is_public",true).neq("user_id",user.id).order("display_name").limit(100),
        supabase.from("social_conversations").select("id,user_low_id,user_high_id,last_message_at").or("user_low_id.eq."+user.id+",user_high_id.eq."+user.id).order("last_message_at",{ascending:false})
      ]);
      if (!active) return;
      setProfiles((people || []) as Profile[]);
      if (convError) setError("Não foi possível carregar suas conversas.");
      const conversationsData = (rows || []) as Conversation[];
      setConversations(conversationsData);
      if (conversationsData.length) {
        const ids = [...new Set(conversationsData.map(c => c.user_low_id === user.id ? c.user_high_id : c.user_low_id))];
        const { data: participants } = await supabase.from("user_profiles").select("user_id,username,display_name,avatar_url").in("user_id",ids);
        if (active && participants) setProfiles(current => [...current.filter(p => !ids.includes(p.user_id)),...(participants as Profile[])]);
        setSelected(conversationsData.some(c => c.id === requestedConversation) ? requestedConversation! : conversationsData[0].id);
      }
      if (active) setLoading(false);
    }
    init();
    return () => { active = false; };
  },[router]);

  const loadMessages = useCallback(async (conversationId: string) => {
    if (!conversationId) { setMessages([]); return; }
    const { data, error: queryError } = await supabase.from("social_messages").select("id,conversation_id,sender_id,body,created_at").eq("conversation_id",conversationId).order("created_at",{ascending:true}).limit(250);
    if (queryError) setError("Não foi possível carregar as mensagens.");
    else setMessages((data || []) as Message[]);
  },[]);

  useEffect(() => {
    if (!selected) { setMessages([]); return; }
    loadMessages(selected);
    const channel = supabase.channel("lootix-chat-"+selected)
      .on("postgres_changes",{event:"INSERT",schema:"public",table:"social_messages",filter:"conversation_id=eq."+selected},() => loadMessages(selected))
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  },[selected,loadMessages]);

  async function startConversation(profile: Profile) {
    setError("");
    const low = [userId,profile.user_id].sort()[0];
    const high = [userId,profile.user_id].sort()[1];
    const { data: created, error: createError } = await supabase.from("social_conversations").insert({user_low_id:low,user_high_id:high}).select("id,user_low_id,user_high_id,last_message_at").single();
    if (created) {
      setConversations(current => [created as Conversation,...current]);
      setProfiles(current => current.some(p => p.user_id === profile.user_id) ? current : [...current,profile]);
      setSelected(created.id);
      setSearch("");
      return;
    }
    if (createError?.code === "23505") {
      const { data: existing } = await supabase.from("social_conversations").select("id,user_low_id,user_high_id,last_message_at").eq("user_low_id",low).eq("user_high_id",high).single();
      if (existing) { setSelected(existing.id); setSearch(""); return; }
    }
    setError("Não foi possível iniciar a conversa. Confira se o perfil está público.");
  }

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = draft.trim();
    if (!value || !selected || sending) return;
    setSending(true); setError("");
    const { error: sendError } = await supabase.from("social_messages").insert({conversation_id:selected,sender_id:userId,body:value});
    if (sendError) setError("Não foi possível enviar. Tente novamente.");
    else { setDraft(""); await loadMessages(selected); await loadConversations(userId); }
    setSending(false);
  }

  const filteredProfiles = profiles.filter(p => p.user_id !== userId && ((p.display_name || "").toLowerCase().includes(search.toLowerCase()) || (p.username || "").toLowerCase().includes(search.toLowerCase()))).slice(0,8);
  const displayName = (p?: Profile) => p?.display_name || (p?.username ? "@"+p.username : "Jogador LOOTIX");
  const stamp = (v: string) => new Date(v).toLocaleString("pt-BR",{dateStyle:"short",timeStyle:"short"});

  if (loading) return <main className="profile-page"><div className="catalog-state">CARREGANDO MENSAGENS...</div></main>;
  return <main className="profile-page messages-page">
    <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/social">SOCIAL</a><a href="/amigos">AMIGOS</a><a href="/notificacoes">NOTIFICAÇÕES</a><a href="/perfil">MEU PERFIL</a></div></header>
    <section className="messages-hero"><div className="eyebrow">CONEXÕES DIRETAS DA COMUNIDADE</div><h1>LOOTIX <span>MESSAGES.</span></h1><p>Converse em particular com outros jogadores da comunidade LOOTIX.</p></section>
    {error && <div className="social-alert" role="alert">{error}</div>}
    <section className="messages-shell">
      <aside className="messages-list">
        <div className="messages-list-title"><div><div className="eyebrow">SUA COMUNIDADE</div><h2>CONVERSAS</h2></div><span>{conversations.length}</span></div>
        <input className="messages-search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar jogador para conversar..."/>
        {search && <div className="messages-discovery">{filteredProfiles.map(p=><button key={p.user_id} onClick={()=>startConversation(p)}><span className="messages-avatar">{p.avatar_url?<img src={p.avatar_url} alt=""/>:"🎮"}</span><span><b>{displayName(p)}</b><small>@{p.username}</small></span><strong>＋</strong></button>)}{!filteredProfiles.length && <small>Nenhum jogador público encontrado.</small>}</div>}
        <div className="messages-conversation-list">{conversations.map(c=>{const p=profileMap[otherId(c)];const last=messages.find(m=>m.conversation_id===c.id);return <button className={"messages-conversation "+(selected===c.id?"active":"")} key={c.id} onClick={()=>setSelected(c.id)}><span className="messages-avatar">{p?.avatar_url?<img src={p.avatar_url} alt=""/>:"🎮"}</span><span className="messages-conversation-copy"><b>{displayName(p)}</b><small>{last?.body || "Abra para ver as mensagens"}</small></span><time>{new Date(c.last_message_at).toLocaleDateString("pt-BR")}</time></button>})}{!conversations.length && !search && <div className="messages-empty-list">Você ainda não tem conversas. Busque um jogador acima para começar!</div>}</div>
      </aside>
      <section className="messages-chat">
        {selectedConversation ? <><header className="messages-chat-head"><span className="messages-avatar">{selectedProfile?.avatar_url?<img src={selectedProfile.avatar_url} alt=""/>:"🎮"}</span><div><b>{displayName(selectedProfile)}</b><small>@{selectedProfile?.username || "jogador"}</small></div><a href={selectedProfile?.username?"/jogador/"+selectedProfile.username:"/social"}>VER PERFIL ↗</a></header><div className="messages-history">{messages.map(m=><div className={"message-bubble "+(m.sender_id===userId?"mine":"theirs")} key={m.id}><p>{m.body}</p><time>{stamp(m.created_at)}</time>{m.sender_id===userId && <button onClick={async()=>{const {error:removeError}=await supabase.from("social_messages").delete().eq("id",m.id);if(removeError)setError("Não foi possível excluir a mensagem.");else await loadMessages(selected);}}>EXCLUIR</button>}</div>)}{!messages.length && <div className="messages-empty-chat"><span>✉</span><b>INÍCIO DA CONVERSA</b><p>Envie a primeira mensagem para começar!</p></div>}</div><form className="messages-composer" onSubmit={sendMessage}><input value={draft} onChange={e=>setDraft(e.target.value.slice(0,2000))} maxLength={2000} placeholder="Digite sua mensagem..." /><button disabled={sending || !draft.trim()}>{sending?"ENVIANDO...":"ENVIAR ↗"}</button></form></> : <div className="messages-empty-chat"><span>✉</span><b>SUAS CONVERSAS COMEÇAM AQUI</b><p>Busque um jogador público e envie uma mensagem.</p></div>}
      </section>
    </section>
    <footer className="catalog-footer">LOOTIX MESSAGES • Conversas privadas entre membros da comunidade.</footer>
  </main>;
}
