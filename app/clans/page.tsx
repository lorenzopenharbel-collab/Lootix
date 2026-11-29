"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Team = { id: string; owner_id: string; name: string; tag: string; description: string; region: string; is_recruiting: boolean; created_at: string; xp: number };
type Member = { id: string; team_id: string; user_id: string; role: "owner" | "captain" | "officer" | "member"; joined_at: string };
type PlayerProfile = { user_id: string; username: string; display_name: string };
type Activity = { id: string; team_id: string; actor_id: string | null; activity_type: "clan_founded" | "member_joined" | "role_changed" | "mission_completed"; metadata: Record<string, unknown>; created_at: string };

const regionOptions = ["BR", "NAE", "NAW", "EU", "ASIA", "OCE", "ME", "GLOBAL"];

const getClanLevel = (xp: number) => Math.floor(Math.max(0, xp) / 500) + 1;
const getClanTitle = (level: number) => level >= 20 ? "ETERNO" : level >= 15 ? "IMORTAL" : level >= 10 ? "MÍTICO" : level >= 7 ? "LENDA" : level >= 5 ? "ELITE" : level >= 3 ? "VETERANO" : level >= 2 ? "COMBATENTE" : "RECRUTA";

export default function ClansPage() {
  const router = useRouter();
  const [teams, setTeams] = useState<Team[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [profiles, setProfiles] = useState<Record<string, PlayerProfile>>({});
  const [userId, setUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [regionFilter, setRegionFilter] = useState("ALL");
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [tag, setTag] = useState("");
  const [description, setDescription] = useState("");
  const [region, setRegion] = useState("BR");
  const [recruiting, setRecruiting] = useState(true);
  const [inviteUsername, setInviteUsername] = useState("");
  const [inviteFeedback, setInviteFeedback] = useState("");
  const [inviting, setInviting] = useState(false);

  async function refresh() {
    const [{ data: teamRows, error: teamError }, { data: memberRows, error: memberError }, { data: activityRows, error: activityError }] = await Promise.all([
      supabase.from("community_teams").select("*").order("created_at", { ascending: false }),
      supabase.from("community_team_members").select("*"),
      supabase.from("community_team_activity").select("*").order("created_at", { ascending: false }).limit(12)
    ]);
    if (teamError || memberError || activityError) {
      setError("Não foi possível carregar os clãs. Tente atualizar a página.");
      setLoading(false);
      return;
    }
    const nextTeams = (teamRows || []) as Team[];
    const nextMembers = (memberRows || []) as Member[];
    const nextActivities = (activityRows || []) as Activity[];
    setTeams(nextTeams);
    setMembers(nextMembers);
    setActivities(nextActivities);
    const ids = [...new Set([...nextMembers.map(member => member.user_id), ...nextActivities.map(activity => activity.actor_id).filter((id): id is string => Boolean(id))])];
    if (ids.length) {
      const { data } = await supabase.from("user_profiles").select("user_id,username,display_name").in("user_id", ids);
      const lookup: Record<string, PlayerProfile> = {};
      (data || []).forEach(profile => { lookup[profile.user_id] = profile as PlayerProfile; });
      setProfiles(lookup);
    } else setProfiles({});
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (active && user) setUserId(user.id);
      await refresh();
    }
    load();
    return () => { active = false; };
  }, []);

  const myMembership = members.find(member => member.user_id === userId);
  const filteredTeams = useMemo(() => teams.filter(team =>
    (regionFilter === "ALL" || team.region === regionFilter) &&
    (team.name + " " + team.tag + " " + team.description).toLowerCase().includes(query.toLowerCase())
  ), [teams, regionFilter, query]);

  async function createTeam(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!userId) { router.push("/conta"); return; }
    setSaving(true); setError("");
    const normalizedTag = tag.trim().toUpperCase();
    if (!/^[A-Z0-9]{2,5}$/.test(normalizedTag)) {
      setError("A tag precisa ter de 2 a 5 letras ou números.");
      setSaving(false); return;
    }
    const { data: team, error: createError } = await supabase.from("community_teams").insert({
      owner_id: userId, name: name.trim(), tag: normalizedTag, description: description.trim(),
      region, is_recruiting: recruiting
    }).select("*").single();
    if (createError || !team) {
      setError(createError?.code === "23505" ? "Essa tag já está em uso. Escolha outra." : "Não foi possível criar o clã. Confira os dados e tente novamente.");
      setSaving(false); return;
    }
    const { error: memberError } = await supabase.from("community_team_members").insert({
      team_id: team.id, user_id: userId, role: "owner"
    });
    if (memberError) {
      await supabase.from("community_teams").delete().eq("id", team.id);
      setError("O clã não pôde ser finalizado. Tente novamente.");
    } else {
      setName(""); setTag(""); setDescription(""); setShowForm(false);
      await refresh();
    }
    setSaving(false);
  }

  async function invitePlayer(team: Team) {
    const username = inviteUsername.trim().replace(/^@/, "").toLowerCase();
    if (!username || !userId) return;
    setInviting(true); setInviteFeedback("");
    const { data: player, error: profileError } = await supabase
      .from("user_profiles")
      .select("user_id,username")
      .eq("username", username)
      .eq("is_public", true)
      .maybeSingle();
    if (profileError || !player) {
      setInviteFeedback("Jogador não encontrado ou perfil privado.");
      setInviting(false); return;
    }
    if (player.user_id === userId) {
      setInviteFeedback("Você já é o líder deste clã.");
      setInviting(false); return;
    }
    const { error: inviteError } = await supabase.from("community_team_invites").insert({
      team_id: team.id, inviter_id: userId, invitee_id: player.user_id
    });
    if (inviteError) {
      setInviteFeedback(inviteError.code === "23505" ? "Já existe um convite pendente para esse jogador." : "Não foi possível enviar. Confira se o jogador já está em um clã.");
    } else {
      setInviteFeedback("Convite enviado para @" + player.username + "!");
      setInviteUsername("");
    }
    setInviting(false);
  }

  async function joinTeam(team: Team) {
    if (!userId) { router.push("/conta"); return; }
    setError("");
    const { error: joinError } = await supabase.from("community_team_members").insert({ team_id: team.id, user_id: userId, role: "member" });
    if (joinError) setError(joinError.code === "23505" ? "Você já faz parte de um clã." : "Não foi possível entrar. Talvez o clã tenha encerrado o recrutamento.");
    else await refresh();
  }

  async function leaveTeam(teamId: string) {
    if (!userId) return;
    const { error: leaveError } = await supabase.from("community_team_members").delete().eq("team_id", teamId).eq("user_id", userId);
    if (leaveError) setError("Não foi possível sair do clã.");
    else await refresh();
  }

  async function removeMember(member: Member) {
    const { error: removeError } = await supabase.from("community_team_members").delete().eq("id", member.id);
    if (removeError) setError("Não foi possível remover o integrante.");
    else await refresh();
  }

  async function updateMemberRole(member: Member, role: "member" | "officer" | "captain") {
    const { error: roleError } = await supabase.from("community_team_members").update({ role }).eq("id", member.id);
    if (roleError) setError("Não foi possível atualizar o cargo. Confira as permissões do clã.");
    else await refresh();
  }

  async function deleteTeam(teamId: string) {
    if (!confirm("Excluir este clã e todos os seus integrantes?")) return;
    const { error: deleteError } = await supabase.from("community_teams").delete().eq("id", teamId);
    if (deleteError) setError("Não foi possível excluir o clã.");
    else await refresh();
  }

  const profileName = (id: string) => profiles[id]?.display_name || (profiles[id]?.username ? "@" + profiles[id].username : "Jogador " + id.slice(0, 5));
  const myTeam = myMembership ? teams.find(team => team.id === myMembership.team_id) : null;

  return <main className="catalog-page teams-page clans-page">
    <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/ranking">RANKING</a><a href="/perfil">MEU PERFIL</a><a href="/eventos">EVENTOS</a><a href="/clan-wars">CLAN WARS</a><a href="/confrontos">CONFRONTOS</a><a href="/minha-colecao">MINHA COLEÇÃO</a></div></header>
    <section className="teams-hero">
      <div className="eyebrow">JOGUE JUNTO • SUBA NO RANKING</div>
      <h1>ENCONTRE SEU <span>CLÃ.</span></h1>
      <p>Crie seu clã, reúna seus parceiros e construa sua reputação na comunidade.</p>
      <div className="teams-hero-bottom"><div><b>{teams.length}</b><span>CLÃS CRIADOS</span></div><div><b>{members.length}</b><span>JOGADORES EM CLÃS</span></div><button onClick={() => userId ? setShowForm(value => !value) : router.push("/conta")}>＋ CRIAR CLÃ</button></div>
    </section>

    {error && <div className="teams-error" role="alert">{error}</div>}

    {showForm && <section className="team-create-panel">
      <div><div className="eyebrow">NOVO CLÃ</div><h2>CRIE SEU <span>CLÃ.</span></h2><p>Você será o líder fundador do clã.</p></div>
      <form onSubmit={createTeam}>
        <label>Nome do clã<input value={name} onChange={e => setName(e.target.value)} minLength={3} maxLength={40} required placeholder="Ex.: Lobos da Ilha"/></label>
        <label>Tag (2–5 caracteres)<input value={tag} onChange={e => setTag(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0,5))} minLength={2} maxLength={5} required placeholder="Ex.: LDI"/></label>
        <label>Região<select value={region} onChange={e => setRegion(e.target.value)}>{regionOptions.map(value => <option key={value}>{value}</option>)}</select></label>
        <label className="team-description-field">Descrição<textarea value={description} onChange={e => setDescription(e.target.value)} maxLength={240} rows={3} placeholder="Apresente o estilo e os objetivos do clã..."/></label>
        <label className="team-check"><input type="checkbox" checked={recruiting} onChange={e => setRecruiting(e.target.checked)}/> <span>RECRUTANDO INTEGRANTES</span></label>
        <div className="team-form-actions"><button className="account-submit" type="submit" disabled={saving}>{saving ? "CRIANDO..." : "CRIAR CLÃ →"}</button><button type="button" onClick={() => setShowForm(false)}>CANCELAR</button></div>
      </form>
    </section>}

    {myTeam && <section className="my-team-banner"><div><div className="eyebrow">SEU CLÃ ATUAL</div><h2>[{myTeam.tag}] {myTeam.name}</h2><p>{myMembership?.role === "owner" ? "Você é o líder deste clã." : "Você faz parte deste esquadrão."}</p></div><span>{myTeam.region}</span></section>}

    <section className="clans-ranking">
      <div className="eyebrow">DISPUTA DA COMUNIDADE</div>
      <h2>RANKING DE <span>CLÃS.</span></h2>
      <p>Classificação por XP conquistado pelos integrantes. Cada novo membro soma 75 XP; fundar um clã concede 100 XP.</p>
      <div className="clans-ranking-list">{[...teams].sort((a,b) => (b.xp || 0)-(a.xp || 0) || a.name.localeCompare(b.name)).slice(0,5).map((team,index) => <div className="clans-ranking-row" key={team.id}><b className="clans-rank-number">{String(index+1).padStart(2,"0")}</b><span className="clans-rank-tag">{team.tag}</span><strong>{team.name}</strong><small>NÍVEL {getClanLevel(team.xp || 0)} • {getClanTitle(getClanLevel(team.xp || 0))} • {team.xp || 0} XP</small></div>)}</div>
    </section>

    <section className="clans-activity">
      <div className="eyebrow">ACONTECE NA COMUNIDADE</div><h2>MURAL DE <span>ATIVIDADES.</span></h2>
      {activities.length === 0 ? <p className="clans-activity-empty">As atividades dos clãs aparecerão aqui quando os jogadores começarem a participar.</p> : <div className="clans-activity-list">{activities.map(activity => { const team = teams.find(item => item.id === activity.team_id); const verb = activity.activity_type === "clan_founded" ? "fundou o clã" : activity.activity_type === "member_joined" ? "entrou no clã" : activity.activity_type === "mission_completed" ? "concluiu uma missão do clã" : "atualizou um cargo no clã"; return <div className="clans-activity-item" key={activity.id}><span className="clans-activity-icon">{activity.activity_type === "clan_founded" ? "🛡️" : activity.activity_type === "member_joined" ? "⚡" : activity.activity_type === "mission_completed" ? "🏆" : "🎖️"}</span><div><b>{activity.actor_id ? profileName(activity.actor_id) : "Jogador LOOTIX"}</b> {verb} <strong>{team ? "[" + team.tag + "] " + team.name : "um clã"}</strong><small>{new Date(activity.created_at).toLocaleString("pt-BR")}</small></div>{Number(activity.metadata?.xp || 0) > 0 && <em>+{Number(activity.metadata.xp)} XP</em>}</div>; })}</div>}
    </section>

    <section className="teams-directory">
      <div className="teams-directory-heading"><div><div className="eyebrow">COMUNIDADE LOOTIX</div><h2>CLÃS <span>DA ILHA.</span></h2><p>Explore clãs abertos e encontre seu próximo esquadrão.</p></div><div className="teams-filters"><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar clã ou tag..."/><select value={regionFilter} onChange={e => setRegionFilter(e.target.value)}><option value="ALL">Todas as regiões</option>{regionOptions.map(value => <option key={value}>{value}</option>)}</select></div></div>
      {loading ? <div className="catalog-state">CARREGANDO CLÃS...</div> : filteredTeams.length === 0 ? <div className="teams-empty"><span>🛡️</span><h3>NENHUM CLÃ ENCONTRADO</h3><p>Seja o primeiro a fundar um clã na sua região.</p></div> : <div className="teams-grid">{filteredTeams.map(team => {
        const roster = members.filter(member => member.team_id === team.id);
        const leader = roster.find(member => member.role === "owner");
        const isMine = roster.some(member => member.user_id === userId);
        const isLeader = team.owner_id === userId;
        return <article className="team-card" key={team.id}>
          <div className="team-card-top"><div className="team-emblem">{team.tag.slice(0,3)}</div><div className="team-card-meta"><span>{team.region} • {roster.length} INTEGRANTE{roster.length === 1 ? "" : "S"}</span><b className={team.is_recruiting ? "recruiting" : "closed"}>{team.is_recruiting ? "● RECRUTANDO" : "● FECHADA"}</b></div></div>
          <h3><a href={"/clans/" + team.id}>{team.name} ↗</a></h3><p className="team-card-description">{team.description || "Clã da comunidade LOOTIX."}</p>
          <div className="team-leader">LÍDER <b>{leader ? profileName(leader.user_id) : "Jogador LOOTIX"}</b></div>
          <div className="clan-xp-panel"><div><b>NÍVEL {getClanLevel(team.xp || 0)} • {getClanTitle(getClanLevel(team.xp || 0))}</b><span>{Math.max(0,team.xp || 0)} / {getClanLevel(team.xp || 0)*500} XP</span></div><div className="clan-xp-track"><i style={{width: ((Math.max(0,team.xp || 0)%500)/500*100) + "%"}}/></div></div>
          <div className="team-roster">{roster.slice(0,5).map(member => <span title={profileName(member.user_id)} key={member.id}>{profileName(member.user_id).slice(0,1).toUpperCase()}</span>)}{roster.length > 5 && <small>+{roster.length - 5}</small>}</div>
          {isLeader && <><div className="team-manage-list">{roster.filter(member => member.role !== "owner").map(member => <div key={member.id}><span>{profileName(member.user_id)}</span><select aria-label={"Cargo de " + profileName(member.user_id)} value={member.role} onChange={event => void updateMemberRole(member, event.target.value as "member" | "officer" | "captain")}><option value="member">MEMBRO</option><option value="officer">OFICIAL</option><option value="captain">CAPITÃO</option></select><button onClick={() => removeMember(member)} aria-label={"Remover " + profileName(member.user_id)}>REMOVER</button></div>)}</div><form className="team-invite-form" onSubmit={event => { event.preventDefault(); void invitePlayer(team); }}><label>CONVIDAR JOGADOR PELO @USUÁRIO<input value={inviteUsername} onChange={event => setInviteUsername(event.target.value)} placeholder="@nome_do_jogador" maxLength={20}/></label><button type="submit" disabled={inviting || !inviteUsername.trim()}>{inviting ? "ENVIANDO..." : "ENVIAR CONVITE →"}</button>{inviteFeedback && <small role="status">{inviteFeedback}</small>}</form></>}
          <div className="team-card-actions">{isMine ? <div className="team-member-actions"><a href={"/equipes/" + team.id + "/chat"}>💬 ABRIR CHAT</a>{!isLeader && <button className="team-leave-button" onClick={() => leaveTeam(team.id)}>SAIR DO CLÃ</button>}{isLeader && <button className="team-delete-button" onClick={() => deleteTeam(team.id)}>EXCLUIR CLÃ</button>}</div> : <button onClick={() => joinTeam(team)} disabled={!team.is_recruiting || Boolean(myMembership)}>{!team.is_recruiting ? "RECRUTAMENTO FECHADO" : myMembership ? "VOCÊ JÁ TEM CLÃ" : "ENTRAR NO CLÃ →"}</button>}</div>
        </article>;
      })}</div>}
    </section>
    <footer className="catalog-footer">LOOTIX • Sistema comunitário de clãs. Perfis privados aparecem com identificação genérica na lista de integrantes.</footer>
  </main>;
}
