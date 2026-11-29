"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type TeamInvite = { id: string; team_id: string; inviter_id: string; invitee_id: string; status: string; created_at: string };
type TeamInfo = { id: string; name: string; tag: string };
type PlayerInfo = { user_id: string; username: string; display_name: string };
type Notification = {
  id: string;
  title: string;
  message: string;
  kind: "achievement" | "challenge" | "info";
  href: string;
  read_at: string | null;
  created_at: string;
};

export default function NotificationsPage() {
  const router = useRouter();
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [invites, setInvites] = useState<TeamInvite[]>([]);
  const [teamInfo, setTeamInfo] = useState<Record<string, TeamInfo>>({});
  const [playerInfo, setPlayerInfo] = useState<Record<string, PlayerInfo>>({});

  async function load() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.replace("/conta"); return; }
    const { data, error: dbError } = await supabase
      .from("user_notifications")
      .select("id,title,message,kind,href,read_at,created_at")
      .order("created_at", { ascending: false })
      .limit(100);
    if (dbError) setError("Não foi possível carregar suas notificações. Tente novamente.");
    else setItems((data || []) as Notification[]);
    const { data: inviteRows } = await supabase.from("community_team_invites")
      .select("id,team_id,inviter_id,invitee_id,status,created_at")
      .eq("status", "pending").eq("invitee_id", user.id).order("created_at", { ascending: false });
    const pending = (inviteRows || []) as TeamInvite[];
    setInvites(pending);
    const teamIds = [...new Set(pending.map(invite => invite.team_id))];
    const inviterIds = [...new Set(pending.map(invite => invite.inviter_id))];
    if (teamIds.length) {
      const { data: teams } = await supabase.from("community_teams").select("id,name,tag").in("id", teamIds);
      const map: Record<string, TeamInfo> = {};
      (teams || []).forEach(team => { map[team.id] = team as TeamInfo; });
      setTeamInfo(map);
    }
    if (inviterIds.length) {
      const { data: players } = await supabase.from("user_profiles").select("user_id,username,display_name").in("user_id", inviterIds);
      const map: Record<string, PlayerInfo> = {};
      (players || []).forEach(player => { map[player.user_id] = player as PlayerInfo; });
      setPlayerInfo(map);
    }
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    async function initialLoad() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.replace("/conta"); return; }
      const { data, error: dbError } = await supabase
        .from("user_notifications")
        .select("id,title,message,kind,href,read_at,created_at")
        .order("created_at", { ascending: false })
        .limit(100);
      if (!active) return;
      if (dbError) setError("Não foi possível carregar suas notificações. Tente novamente.");
      else setItems((data || []) as Notification[]);
      const { data: inviteRows } = await supabase.from("community_team_invites")
        .select("id,team_id,inviter_id,invitee_id,status,created_at")
        .eq("status", "pending").eq("invitee_id", user.id).order("created_at", { ascending: false });
      const pending = (inviteRows || []) as TeamInvite[];
      if (!active) return;
      setInvites(pending);
      const teamIds = [...new Set(pending.map(invite => invite.team_id))];
      const inviterIds = [...new Set(pending.map(invite => invite.inviter_id))];
      if (teamIds.length) {
        const { data: teams } = await supabase.from("community_teams").select("id,name,tag").in("id", teamIds);
        const map: Record<string, TeamInfo> = {};
        (teams || []).forEach(team => { map[team.id] = team as TeamInfo; });
        if (active) setTeamInfo(map);
      }
      if (inviterIds.length) {
        const { data: players } = await supabase.from("user_profiles").select("user_id,username,display_name").in("user_id", inviterIds);
        const map: Record<string, PlayerInfo> = {};
        (players || []).forEach(player => { map[player.user_id] = player as PlayerInfo; });
        if (active) setPlayerInfo(map);
      }
      setLoading(false);
    }
    initialLoad();
    return () => { active = false; };
  }, [router]);

  const unread = items.filter(item => !item.read_at).length;

  async function markRead(item: Notification) {
    if (item.read_at) { router.push(item.href || "/notificacoes"); return; }
    setBusy(true);
    const readAt = new Date().toISOString();
    const { error: updateError } = await supabase.from("user_notifications").update({ read_at: readAt }).eq("id", item.id);
    if (updateError) setError("Não foi possível atualizar esta notificação.");
    else {
      setItems(current => current.map(entry => entry.id === item.id ? { ...entry, read_at: readAt } : entry));
      router.push(item.href || "/notificacoes");
    }
    setBusy(false);
  }

  async function markAllRead() {
    setBusy(true);
    const readAt = new Date().toISOString();
    const { error: updateError } = await supabase.from("user_notifications").update({ read_at: readAt }).is("read_at", null);
    if (updateError) setError("Não foi possível marcar todas como lidas.");
    else setItems(current => current.map(item => ({ ...item, read_at: item.read_at || readAt })));
    setBusy(false);
  }

  async function respondToInvite(invite: TeamInvite, accept: boolean) {
    setBusy(true); setError("");
    if (accept) {
      const { error: joinError } = await supabase.from("community_team_members").insert({
        team_id: invite.team_id, user_id: invite.invitee_id, role: "member"
      });
      if (joinError) {
        setError(joinError.code === "23505" ? "Você já está em uma equipe." : "Não foi possível aceitar. A equipe pode ter fechado o recrutamento.");
        setBusy(false); return;
      }
    }
    const { error: responseError } = await supabase.from("community_team_invites")
      .update({ status: accept ? "accepted" : "declined", responded_at: new Date().toISOString() })
      .eq("id", invite.id).eq("status", "pending");
    if (responseError) {
      if (accept) await supabase.from("community_team_members").delete().eq("team_id", invite.team_id).eq("user_id", invite.invitee_id);
      setError("Não foi possível registrar sua resposta. Tente novamente.");
    } else {
      setInvites(current => current.filter(item => item.id !== invite.id));
      if (accept) router.push("/equipes");
    }
    setBusy(false);
  }

  const dateLabel = (value: string) => new Date(value).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

  return <main className="profile-page notifications-page">
    <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/social">SOCIAL</a><a href="/mensagens">MENSAGENS</a><a href="/amigos">AMIGOS</a><a href="/minha-colecao">MINHA COLEÇÃO</a><a href="/desafios">DESAFIOS</a><a href="/conquistas">CONQUISTAS</a></div></header>
    <section className="notifications-hero">
      <div className="eyebrow">CENTRAL DE AVISOS</div>
      <h1>SUAS <span>NOTIFICAÇÕES.</span></h1>
      <p>Acompanhe curtidas, comentários, conquistas e novidades da sua comunidade LOOTIX.</p>
      <div className="notification-summary"><strong>{unread}</strong><span>NÃO LIDAS</span></div>
      {unread > 0 && <button className="account-submit notification-mark-all" onClick={markAllRead} disabled={busy}>MARCAR TODAS COMO LIDAS</button>}
    </section>
    {invites.length > 0 && <section className="team-invites-inbox"><div className="eyebrow">ESQUADRÕES DA COMUNIDADE</div><h2>CONVITES DE <span>EQUIPE.</span></h2>{invites.map(invite => <article className="team-invite-card" key={invite.id}><div><b>[{teamInfo[invite.team_id]?.tag || "TEAM"}] {teamInfo[invite.team_id]?.name || "Equipe LOOTIX"}</b><p>{playerInfo[invite.inviter_id]?.display_name || (playerInfo[invite.inviter_id]?.username ? "@" + playerInfo[invite.inviter_id].username : "Um líder")} convidou você para entrar no esquadrão.</p><small>{dateLabel(invite.created_at)}</small></div><div className="team-invite-actions"><button disabled={busy} onClick={() => respondToInvite(invite, true)}>ACEITAR</button><button disabled={busy} onClick={() => respondToInvite(invite, false)}>RECUSAR</button></div></article>)}</section>}
    {loading ? <div className="catalog-state">CARREGANDO NOTIFICAÇÕES...</div> : error ? <div className="catalog-state">{error}</div> : items.length === 0 ? <div className="notifications-empty"><div>🔔</div><h2>TUDO TRANQUILO POR AQUI.</h2><p>Quando você desbloquear uma conquista ou concluir um desafio, o aviso aparecerá aqui.</p><a href="/desafios">VER DESAFIOS →</a></div> : <section className="notification-list">
      {items.map(item => <article className={"notification-card " + (!item.read_at ? "notification-unread" : "")} key={item.id}>
        <div className="notification-icon">{item.kind === "achievement" ? "🏅" : item.kind === "challenge" ? "🏆" : "🔔"}</div>
        <div className="notification-copy"><div className="notification-meta"><span>{item.kind === "achievement" ? "CONQUISTA" : item.kind === "challenge" ? "DESAFIO" : "AVISO"}</span>{!item.read_at && <b>NOVA</b>}</div><h2>{item.title}</h2><p>{item.message}</p><small>{dateLabel(item.created_at)}</small></div>
        <button onClick={() => markRead(item)} disabled={busy}>{item.read_at ? "ABRIR →" : "VER AVISO →"}</button>
      </article>)}
    </section>}
    <div className="achievement-actions"><a href="/minha-colecao">MINHA COLEÇÃO →</a><a href="/desafios">VER DESAFIOS ↗</a></div>
    <footer className="catalog-footer">LOOTIX • Seus avisos são privados e vinculados à sua conta.</footer>
  </main>;
}
