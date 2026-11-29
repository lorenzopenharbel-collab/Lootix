"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Team = { id: string; name: string; tag: string; region: string };
type Message = { id: string; team_id: string; sender_id: string; body: string; created_at: string };
type Profile = { user_id: string; username: string; display_name: string };

export default function TeamChatPage() {
  const params = useParams<{ teamId: string }>();
  const teamId = params.teamId;
  const router = useRouter();
  const [team, setTeam] = useState<Team | null>(null);
  const [userId, setUserId] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [profiles, setProfiles] = useState<Record<string, Profile>>({});
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const loadMessages = useCallback(async (quiet = false) => {
    if (!teamId) return;
    if (!quiet) setLoading(true);
    const { data, error: messageError } = await supabase
      .from("community_team_messages")
      .select("id,team_id,sender_id,body,created_at")
      .eq("team_id", teamId)
      .order("created_at", { ascending: true })
      .limit(100);
    if (messageError) {
      setError("Não foi possível carregar o chat. Confira se você ainda faz parte da equipe.");
      setLoading(false);
      return;
    }
    const rows = (data || []) as Message[];
    setMessages(rows);
    const ids = [...new Set(rows.map(row => row.sender_id))];
    if (ids.length) {
      const { data: people } = await supabase.from("user_profiles")
        .select("user_id,username,display_name").in("user_id", ids);
      const lookup: Record<string, Profile> = {};
      (people || []).forEach(person => { lookup[person.user_id] = person as Profile; });
      setProfiles(lookup);
    }
    setLoading(false);
  }, [teamId]);

  useEffect(() => {
    let active = true;
    async function init() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.replace("/conta"); return; }
      if (!active) return;
      setUserId(user.id);
      const [{ data: teamRow }, { data: membership }] = await Promise.all([
        supabase.from("community_teams").select("id,name,tag,region").eq("id", teamId).maybeSingle(),
        supabase.from("community_team_members").select("id").eq("team_id", teamId).eq("user_id", user.id).maybeSingle()
      ]);
      if (!active) return;
      if (!teamRow || !membership) {
        setError("Este chat é exclusivo para integrantes da equipe.");
        setLoading(false);
        return;
      }
      setTeam(teamRow as Team);
      await loadMessages();
    }
    init();
    return () => { active = false; };
  }, [teamId, router, loadMessages]);

  useEffect(() => {
    if (!teamId || !userId) return;
    const channel = supabase.channel("team-chat-" + teamId)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "community_team_messages", filter: "team_id=eq." + teamId }, payload => {
        const incoming = payload.new as Message;
        setMessages(current => current.some(item => item.id === incoming.id) ? current : [...current, incoming].slice(-100));
        void supabase.from("user_profiles").select("user_id,username,display_name").eq("user_id", incoming.sender_id).maybeSingle()
          .then(({ data }) => { if (data) setProfiles(current => ({ ...current, [data.user_id]: data as Profile })); });
      })
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [teamId, userId]);

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = draft.trim();
    if (!body || !userId || sending) return;
    setSending(true); setError("");
    const { data, error: sendError } = await supabase.from("community_team_messages")
      .insert({ team_id: teamId, sender_id: userId, body })
      .select("id,team_id,sender_id,body,created_at").single();
    if (sendError) setError("Não foi possível enviar. Apenas integrantes podem conversar neste chat.");
    else {
      setDraft("");
      if (data) setMessages(current => current.some(item => item.id === data.id) ? current : [...current, data as Message].slice(-100));
    }
    setSending(false);
  }

  const displayName = (id: string) => profiles[id]?.display_name || (profiles[id]?.username ? "@" + profiles[id].username : "Jogador LOOTIX");
  const dateLabel = useMemo(() => (value: string) => new Date(value).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }), []);

  return <main className="profile-page team-chat-page">
    <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/equipes">EQUIPES</a><a href="/notificacoes">NOTIFICAÇÕES</a></div></header>
    <section className="team-chat-shell">
      <div className="team-chat-heading"><div><div className="eyebrow">CHAT PRIVADO DO ESQUADRÃO • {team?.region || "LOOTIX"}</div><h1>[{team?.tag || "TEAM"}] {team?.name || "CHAT DA EQUIPE"}</h1><p>Converse com os integrantes da sua equipe em tempo real.</p></div><a href="/equipes">← VOLTAR ÀS EQUIPES</a></div>
      {error && <div className="teams-error" role="alert">{error}</div>}
      <section className="team-chat-messages" aria-live="polite">
        {loading ? <div className="catalog-state">CARREGANDO CONVERSA...</div> : messages.length === 0 ? <div className="teams-empty"><span>💬</span><h3>O CHAT ESTÁ VAZIO</h3><p>Envie a primeira mensagem e organize sua próxima partida.</p></div> : messages.map(message => <article className={"team-chat-message " + (message.sender_id === userId ? "own-message" : "")} key={message.id}><div className="team-chat-message-meta"><b>{message.sender_id === userId ? "Você" : displayName(message.sender_id)}</b><time>{dateLabel(message.created_at)}</time></div><p>{message.body}</p></article>)}
      </section>
      <form className="team-chat-composer" onSubmit={sendMessage}><textarea value={draft} onChange={event => setDraft(event.target.value)} maxLength={1000} rows={2} placeholder="Escreva uma mensagem para sua equipe..." disabled={!team || sending}/><div><small>{draft.length}/1000 • Apenas membros podem ler e enviar mensagens</small><button type="submit" disabled={!team || !draft.trim() || sending}>{sending ? "ENVIANDO..." : "ENVIAR →"}</button></div></form>
    </section>
    <footer className="catalog-footer">LOOTIX • Chat privado da comunidade.</footer>
  </main>;
}
