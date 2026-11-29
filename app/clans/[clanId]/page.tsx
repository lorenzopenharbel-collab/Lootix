"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Clan = { id: string; owner_id: string; name: string; tag: string; description: string; region: string; is_recruiting: boolean; xp: number; created_at: string };
type Member = { id: string; team_id: string; user_id: string; role: "owner" | "captain" | "officer" | "member"; joined_at: string };
type Profile = { user_id: string; username: string; display_name: string; avatar_url?: string | null };
type Activity = { id: string; team_id: string; actor_id: string | null; activity_type: string; metadata: Record<string, unknown>; created_at: string };
type Showdown = { id: string; challenger_team_id: string; challenged_team_id: string; challenger_score: number | null; challenged_score: number | null; result_status: string; winner_team_id: string | null; created_at: string };
type Branding = { team_id: string; shield_shape: "classic" | "angular" | "round" | "royal"; symbol: "star" | "crown" | "flame" | "bolt" | "wolf" | "skull" | "target" | "dragon"; primary_color: string; secondary_color: string; banner_style: "grid" | "stripes" | "energy" | "stealth"; updated_at?: string };
type RivalTeam = { id: string; name: string; tag: string };
const defaultBranding: Omit<Branding, "team_id"> = { shield_shape: "classic", symbol: "star", primary_color: "#a5f04b", secondary_color: "#111927", banner_style: "grid" };
const symbolGlyph: Record<Branding["symbol"], string> = { star: "✦", crown: "♛", flame: "♨", bolt: "ϟ", wolf: "狼", skull: "☠", target: "◎", dragon: "龍" };

const roleNames: Record<Member["role"], string> = { owner: "LÍDER", captain: "CAPITÃO", officer: "OFICIAL", member: "MEMBRO" };

const clanLevelRewards = [{"level":1,"title":"Recruta","reward":"Insígnia inicial","icon":"🛡️"},{"level":2,"title":"Combatente","reward":"Emblema de Bronze","icon":"🥉"},{"level":3,"title":"Veterano","reward":"Título Veterano","icon":"⚔️"},{"level":5,"title":"Elite","reward":"Moldura Prateada","icon":"🥈"},{"level":7,"title":"Lenda","reward":"Título Lenda","icon":"🔥"},{"level":10,"title":"Mítico","reward":"Emblema Mítico","icon":"💎"},{"level":15,"title":"Imortal","reward":"Moldura Lendária","icon":"👑"},{"level":20,"title":"Eterno","reward":"Título Eterno","icon":"🌟"}] as const;
const getClanLevel = (xp: number) => Math.floor(Math.max(0, xp) / 500) + 1;
const getClanTitle = (level: number) => [...clanLevelRewards].reverse().find(item => item.level <= level)?.title || "Recruta";

export default function ClanDetailPage() {
  const params = useParams<{ clanId: string }>();
  const clanId = params.clanId;
  const router = useRouter();
  const [clan, setClan] = useState<Clan | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [profiles, setProfiles] = useState<Record<string, Profile>>({});
  const [activities, setActivities] = useState<Activity[]>([]);
  const [showdowns, setShowdowns] = useState<Showdown[]>([]);
  const [rivalTeams, setRivalTeams] = useState<Record<string, RivalTeam>>({});
  const [branding, setBranding] = useState<Omit<Branding, "team_id">>(defaultBranding);
  const [brandingOpen, setBrandingOpen] = useState(false);
  const [brandingSaving, setBrandingSaving] = useState(false);
  const [brandingFeedback, setBrandingFeedback] = useState("");
  const [userId, setUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const [{ data: clanRow, error: clanError }, { data: memberRows, error: memberError }, { data: activityRows }, { data: showdownRows }, { data: brandingRow }] = await Promise.all([
      supabase.from("community_teams").select("*").eq("id", clanId).maybeSingle(),
      supabase.from("community_team_members").select("*").eq("team_id", clanId).order("joined_at", { ascending: true }),
      supabase.from("community_team_activity").select("*").eq("team_id", clanId).order("created_at", { ascending: false }).limit(20),
      supabase.from("community_team_challenges").select("id,challenger_team_id,challenged_team_id,challenger_score,challenged_score,result_status,winner_team_id,created_at").or("challenger_team_id.eq." + clanId + ",challenged_team_id.eq." + clanId).eq("result_status", "confirmed").order("created_at", { ascending: false }).limit(100),
      supabase.from("community_team_branding").select("*").eq("team_id", clanId).maybeSingle()
    ]);
    if (clanError || memberError || !clanRow) {
      setError("Não foi possível encontrar este clã. Ele pode ter sido removido ou estar indisponível.");
      setLoading(false);
      return;
    }
    const roster = (memberRows || []) as Member[];
    const history = (activityRows || []) as Activity[];
    setClan(clanRow as Clan);
    if (brandingRow) { const { team_id: _teamId, updated_at: _updatedAt, ...savedBranding } = brandingRow as Branding; setBranding({ ...defaultBranding, ...savedBranding }); } else setBranding(defaultBranding);
    setMembers(roster);
    setActivities(history);
    setShowdowns((showdownRows || []) as Showdown[]);
    const rivalIds = [...new Set((showdownRows || []).map((match: Showdown) => match.challenger_team_id === clanId ? match.challenged_team_id : match.challenger_team_id))];
    if (rivalIds.length) {
      const { data: rivals } = await supabase.from("community_teams").select("id,name,tag").in("id", rivalIds);
      const rivalLookup: Record<string, RivalTeam> = {};
      (rivals || []).forEach(team => { rivalLookup[team.id] = team as RivalTeam; });
      setRivalTeams(rivalLookup);
    } else setRivalTeams({});
    const ids = [...new Set([...roster.map(item => item.user_id), ...history.map(item => item.actor_id).filter((id): id is string => Boolean(id))])];
    if (ids.length) {
      const { data } = await supabase.from("user_profiles").select("user_id,username,display_name,avatar_url").in("user_id", ids);
      const lookup: Record<string, Profile> = {};
      (data || []).forEach(profile => { lookup[profile.user_id] = profile as Profile; });
      setProfiles(lookup);
    } else setProfiles({});
    setLoading(false);
  }, [clanId]);

  useEffect(() => {
    let active = true;
    async function init() {
      const { data: { user } } = await supabase.auth.getUser();
      if (active && user) setUserId(user.id);
      await load();
    }
    void init();
    return () => { active = false; };
  }, [load]);

  const member = members.find(item => item.user_id === userId);
  const leader = members.find(item => item.role === "owner");
  const xp = clan?.xp || 0;
  const level = getClanLevel(xp);
  const progress = (Math.max(0, xp) % 500) / 500 * 100;
  const unlockedClanRewards = clanLevelRewards.filter(item => item.level <= level);
  const nextClanReward = clanLevelRewards.find(item => item.level > level) || null;
  const clanTitle = getClanTitle(level);
  const nameOf = (id: string) => profiles[id]?.display_name || (profiles[id]?.username ? "@" + profiles[id].username : "Jogador LOOTIX");
  const wins = showdowns.filter(match => match.winner_team_id === clanId).length;
  const losses = showdowns.filter(match => match.winner_team_id && match.winner_team_id !== clanId).length;
  const draws = showdowns.filter(match => !match.winner_team_id).length;
  const winRate = showdowns.length ? Math.round(wins / showdowns.length * 100) : 0;

  async function joinClan() {
    if (!clan) return;
    if (!userId) { router.push("/conta"); return; }
    if (member || !clan.is_recruiting) return;
    setJoining(true);
    setError("");
    const { error: joinError } = await supabase.from("community_team_members").insert({ team_id: clan.id, user_id: userId, role: "member" });
    if (joinError) setError(joinError.code === "23505" ? "Você já faz parte de um clã." : "Não foi possível entrar. Talvez você já esteja em outro clã.");
    else await load();
    setJoining(false);
  }

  async function saveBranding() {
    if (!clan || clan.owner_id !== userId) return;
    setBrandingSaving(true); setBrandingFeedback("");
    const { error: saveError } = await supabase.from("community_team_branding").upsert({ team_id: clan.id, ...branding, updated_at: new Date().toISOString() }, { onConflict: "team_id" });
    if (saveError) setBrandingFeedback("Não foi possível salvar. Confira sua conexão e tente novamente.");
    else setBrandingFeedback("IDENTIDADE DO CLÃ SALVA!");
    setBrandingSaving(false);
  }

  const hallMilestones = [
    { id: "founder", icon: "🏛️", title: "Fundação", detail: "O clã foi criado e sua história começou.", unlocked: true },
    { id: "first-win", icon: "🏆", title: "Primeira conquista", detail: "Vencer o primeiro confronto confirmado.", unlocked: wins >= 1 },
    { id: "five-wins", icon: "⚔️", title: "Dominadores", detail: "Alcançar 5 vitórias no Clan Wars.", unlocked: wins >= 5 },
    { id: "ten-members", icon: "👥", title: "Esquadrão completo", detail: "Reunir 10 integrantes no clã.", unlocked: members.length >= 10 },
    { id: "elite", icon: "💎", title: "Rumo à elite", detail: "Alcançar o nível 5 do clã.", unlocked: level >= 5 },
    { id: "veterans", icon: "📜", title: "História viva", detail: "Registrar 10 atividades no mural.", unlocked: activities.length >= 10 }
  ];
  const hallUnlocked = hallMilestones.filter(item => item.unlocked).length;

  const activityText = (item: Activity) => {
    if (item.activity_type === "clan_founded") return "fundou este clã";
    if (item.activity_type === "member_joined") return "entrou para o clã";
    if (item.activity_type === "role_changed") return "atualizou um cargo";
    return "participou de uma atividade";
  };

  return <main className="profile-page clan-detail-page">
    <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/clans">CLÃS</a><a href="/clan-wars">CLAN WARS</a><a href="/equipes">EQUIPES</a><a href="/ranking">RANKING</a><a href="/perfil">MEU PERFIL</a></div></header>
    <section className="clan-detail-shell">
      <a className="clan-back-link" href="/clans">← VOLTAR AOS CLÃS</a>
      {loading ? <div className="catalog-state">CARREGANDO PERFIL DO CLÃ...</div> : error && !clan ? <div className="teams-error" role="alert">{error}</div> : clan && <>
        <section className={"clan-profile-cover banner-" + branding.banner_style} style={{ borderColor: branding.primary_color, backgroundColor: branding.secondary_color }}><div className="clan-cover-glow" style={{ background: "radial-gradient(circle, " + branding.primary_color + "38, transparent 68%)" }}></div><div className="clan-cover-brand"><span>LOOTIX CLAN PROFILE</span><b>THE ISLAND IS OURS.</b><small>IDENTIDADE • HISTÓRIA • CONQUISTAS</small></div><div className={"clan-cover-crest crest-shape-" + branding.shield_shape} style={{ borderColor: branding.primary_color, color: branding.primary_color }}><span>{symbolGlyph[branding.symbol]}</span><b>{clan.tag.slice(0,3)}</b></div></section>
        <section className="clan-detail-hero">
          <div className={"clan-detail-emblem clan-custom-crest crest-shape-" + branding.shield_shape} style={{ borderColor: branding.primary_color, color: branding.primary_color, backgroundColor: branding.secondary_color }}><span>{symbolGlyph[branding.symbol]}</span><b>{clan.tag.slice(0, 3)}</b><small>LOOTIX</small></div>
          <div className="clan-detail-copy"><div className="eyebrow">LOOTIX CLANS • REGIÃO {clan.region}</div><h1>[{clan.tag}] {clan.name}</h1><p>{clan.description || "Um clã da comunidade LOOTIX pronto para conquistar a ilha."}</p><div className="clan-detail-status"><span className={clan.is_recruiting ? "recruiting" : "closed"}>{clan.is_recruiting ? "● RECRUTANDO" : "● RECRUTAMENTO FECHADO"}</span><span>FUNDADO EM {new Date(clan.created_at).toLocaleDateString("pt-BR")}</span></div></div>
          <div className="clan-detail-actions">{member ? <><span className="clan-member-pill">✓ VOCÊ É INTEGRANTE</span><a href={"/equipes/" + clan.id + "/chat"}>ABRIR CHAT ↗</a></> : <button onClick={() => void joinClan()} disabled={!clan.is_recruiting || joining}>{joining ? "ENTRANDO..." : clan.is_recruiting ? "ENTRAR NO CLÃ →" : "RECRUTAMENTO FECHADO"}</button>}</div>
        </section>
        {error && <div className="teams-error" role="alert">{error}</div>}
        {clan.owner_id === userId && <section className="clan-customizer-panel"><div className="clan-customizer-heading"><div><div className="eyebrow">IDENTIDADE DO CLÃ</div><h2>CLAN <span>CUSTOMIZER.</span></h2><p>Monte um visual único para representar seu esquadrão.</p></div><button type="button" onClick={() => setBrandingOpen(!brandingOpen)}>{brandingOpen ? "FECHAR EDITOR −" : "PERSONALIZAR CLÃ +"}</button></div>{brandingOpen && <div className="clan-customizer-content"><div className={"clan-banner-preview banner-" + branding.banner_style} style={{ borderColor: branding.primary_color }}><div className={"clan-customizer-preview-crest crest-shape-" + branding.shield_shape} style={{ borderColor: branding.primary_color, color: branding.primary_color, backgroundColor: branding.secondary_color }}><span>{symbolGlyph[branding.symbol]}</span><b>{clan.tag.slice(0, 3)}</b></div><div><small>LOOTIX CLAN</small><strong>[{clan.tag}] {clan.name}</strong><span>SEU ESQUADRÃO. SUA MARCA.</span></div></div><div className="clan-customizer-controls"><label>FORMATO DO ESCUDO<select value={branding.shield_shape} onChange={event => setBranding({ ...branding, shield_shape: event.target.value as Branding["shield_shape"] })}><option value="classic">Clássico</option><option value="angular">Angular</option><option value="round">Arredondado</option><option value="royal">Real</option></select></label><label>SÍMBOLO<select value={branding.symbol} onChange={event => setBranding({ ...branding, symbol: event.target.value as Branding["symbol"] })}><option value="star">Estrela</option><option value="crown">Coroa</option><option value="flame">Chama</option><option value="bolt">Raio</option><option value="wolf">Lobo</option><option value="skull">Caveira</option><option value="target">Alvo</option><option value="dragon">Dragão</option></select></label><label>ESTILO DO BANNER<select value={branding.banner_style} onChange={event => setBranding({ ...branding, banner_style: event.target.value as Branding["banner_style"] })}><option value="grid">Grade tática</option><option value="stripes">Listras</option><option value="energy">Energia</option><option value="stealth">Furtivo</option></select></label><label className="clan-color-control">COR PRINCIPAL<input type="color" value={branding.primary_color} onChange={event => setBranding({ ...branding, primary_color: event.target.value })}/></label><label className="clan-color-control">COR SECUNDÁRIA<input type="color" value={branding.secondary_color} onChange={event => setBranding({ ...branding, secondary_color: event.target.value })}/></label></div><div className="clan-customizer-save"><span role="status">{brandingFeedback}</span><button type="button" onClick={() => void saveBranding()} disabled={brandingSaving}>{brandingSaving ? "SALVANDO..." : "SALVAR IDENTIDADE →"}</button></div></div>}</section>}
        <div className="clan-missions-entry"><div><span>⚡</span><div><b>MISSÕES DO CLÃ</b><small>Complete objetivos coletivos e ganhe XP para o esquadrão.</small></div></div><a href={"/clans/" + clanId + "/missoes"}>ABRIR MISSÕES →</a></div>
        <section className="clan-detail-stats">
          <article><span>INTEGRANTES</span><b>{members.length}</b></article>
          <article><span>NÍVEL DO CLÃ</span><b>{level}</b></article>
          <article><span>XP TOTAL</span><b>{xp.toLocaleString("pt-BR")}</b></article>
          <article><span>REGIÃO</span><b>{clan.region}</b></article>
        </section>
        <section className="clan-war-record"><div className="eyebrow">HISTÓRICO COMPETITIVO</div><h2>REGISTRO DE <span>BATALHA.</span></h2><div className="clan-war-record-grid"><article><b>{wins}</b><span>VITÓRIAS</span></article><article><b>{losses}</b><span>DERROTAS</span></article><article><b>{draws}</b><span>EMPATES</span></article><article><b>{winRate}%</b><span>APROVEITAMENTO</span></article></div><p>{showdowns.length ? showdowns.length + " confrontos com resultado confirmado." : "Este clã ainda não possui resultados confirmados no Clan Wars."}</p></section>
        <section className="clan-victory-gallery"><div className="eyebrow">MOMENTOS DE GLÓRIA</div><h2>GALERIA DE <span>VITÓRIAS.</span></h2><p>Os resultados confirmados do seu clã no LOOTIX Clan Wars.</p><div className="clan-victory-grid">{showdowns.filter(match => match.winner_team_id === clanId).slice(0,3).map(match => { const rivalId = match.challenger_team_id === clanId ? match.challenged_team_id : match.challenger_team_id; const selfScore = match.challenger_team_id === clanId ? match.challenger_score : match.challenged_score; const rivalScore = match.challenger_team_id === clanId ? match.challenged_score : match.challenger_score; const rival = rivalTeams[rivalId]; return <article key={match.id} className="clan-victory-card"><div className="clan-victory-trophy">🏆</div><div className="clan-victory-label">VITÓRIA CONFIRMADA</div><strong>VS {rival ? "[" + rival.tag + "] " + rival.name : "CLÃ ADVERSÁRIO"}</strong><div className="clan-victory-score"><b>{selfScore ?? "—"}</b><span>:</span><b>{rivalScore ?? "—"}</b></div><small>{new Date(match.created_at).toLocaleDateString("pt-BR")}</small></article>; })}{showdowns.filter(match => match.winner_team_id === clanId).length === 0 && <div className="clan-victory-empty">🏆<b>PRIMEIRA VITÓRIA A CAMINHO</b><span>Quando o clã vencer um confronto confirmado, ele aparecerá aqui.</span></div>}</div></section>
        <section className="clan-detail-xp"><div><div><span>PROGRESSO DO CLÃ</span><b>NÍVEL {level} • {xp} / {level * 500} XP</b></div><div className="clan-xp-track"><i style={{ width: progress + "%" }}/></div></div><small>{Math.max(0, level * 500 - xp)} XP PARA O PRÓXIMO NÍVEL</small></section>
        <section className="clan-level-rewards">
          <div className="clan-level-rewards-heading"><div><div className="eyebrow">PROGRESSÃO DO ESQUADRÃO</div><h2>CLAN <span>LEVELS.</span></h2><p>O nível coletivo desbloqueia títulos e identidade visual exclusivos dentro da LOOTIX.</p></div><div className="clan-level-current"><small>TÍTULO ATUAL</small><b>{clanTitle}</b><span>NÍVEL {level}</span></div></div>
          <div className="clan-level-reward-grid">{unlockedClanRewards.map(item => <article className="clan-level-reward unlocked" key={item.level}><span>{item.icon}</span><div><b>{item.reward}</b><small>NÍVEL {item.level} • DESBLOQUEADO</small></div><i>✓</i></article>)}
          {nextClanReward && <article className="clan-level-reward next"><span>{nextClanReward.icon}</span><div><b>{nextClanReward.reward}</b><small>NÍVEL {nextClanReward.level} • PRÓXIMO DESBLOQUEIO</small></div><i>🔒</i></article>}</div>
          <div className="clan-level-footnote">Recompensas cosméticas da comunidade LOOTIX; não são itens oficiais nem concedem conteúdo na conta Fortnite.</div>
        </section>
        <section className="clan-hall">
          <div className="clan-hall-heading"><div><div className="eyebrow">SEDE OFICIAL DO ESQUADRÃO</div><h2>CLAN <span>HALL.</span></h2><p>Um lugar para guardar as conquistas, marcos e recompensas que contam a história deste clã.</p></div><div className="clan-hall-score"><b>{hallUnlocked}/{hallMilestones.length}</b><span>MARCOS CONQUISTADOS</span></div></div>
          <div className="clan-hall-trophy-case"><div className="clan-hall-shelf-title"><span>🏆</span><b>GALERIA DE TROFÉUS</b><small>{wins} VITÓRIAS REGISTRADAS</small></div><div className="clan-hall-trophies">{showdowns.filter(match => match.winner_team_id === clanId).slice(0,6).map((match,index) => { const rivalId = match.challenger_team_id === clanId ? match.challenged_team_id : match.challenger_team_id; const rival = rivalTeams[rivalId]; const own = match.challenger_team_id === clanId ? match.challenger_score : match.challenged_score; const other = match.challenger_team_id === clanId ? match.challenged_score : match.challenger_score; return <article key={match.id} className="clan-hall-trophy"><span>{index === 0 ? "🏆" : "🥇"}</span><b>{rival ? rival.tag : "RIVAL"}</b><strong>{own ?? "—"} : {other ?? "—"}</strong><small>{new Date(match.created_at).toLocaleDateString("pt-BR")}</small></article>; })}{wins === 0 && <div className="clan-hall-empty">🏆<b>O PRIMEIRO TROFÉU AINDA ESTÁ ESPERANDO.</b><span>As vitórias confirmadas do Clan Wars serão exibidas nesta galeria.</span></div>}</div></div>
          <div className="clan-hall-milestones"><div className="clan-hall-subheading"><b>HALL OF FAME</b><span>{hallUnlocked} DE {hallMilestones.length} DESBLOQUEADOS</span></div><div className="clan-hall-achievements">{hallMilestones.map(item => <article key={item.id} className={item.unlocked ? "earned" : "locked"}><span>{item.icon}</span><div><b>{item.title}</b><small>{item.detail}</small></div><i>{item.unlocked ? "✓" : "🔒"}</i></article>)}</div></div>
          <div className="clan-hall-bottom"><div><span>🎖️</span><div><b>VITRINE DE RECOMPENSAS</b><small>{unlockedClanRewards.length} recompensas de nível desbloqueadas e exibidas acima.</small></div></div><a href="/clans">VER OUTROS CLÃS ↗</a></div>
          <p className="clan-hall-note">O Hall registra apenas dados reais disponíveis no perfil: confrontos confirmados, integrantes, nível e atividades. Histórico de temporadas será adicionado quando houver temporadas competitivas de clãs.</p>
        </section>
        <div className="clan-detail-columns">
          <section className="clan-detail-panel"><div className="eyebrow">QUEM FAZ PARTE</div><h2>ELENCO DO <span>CLÃ.</span></h2><div className="clan-detail-roster">{members.map(person => { const profile = profiles[person.user_id]; const label = nameOf(person.user_id); return <article className="clan-roster-player" key={person.id}><div className="clan-player-avatar">{profile?.avatar_url ? <img src={profile.avatar_url} alt=""/> : label.slice(0,1).toUpperCase()}</div><div className="clan-player-info"><b>{label}</b><small>{profile?.username ? "@" + profile.username : "JOGADOR LOOTIX"}</small><small>DESDE {new Date(person.joined_at).toLocaleDateString("pt-BR")}</small></div><span className={"clan-role clan-role-" + person.role}>{roleNames[person.role]}</span>{profile?.username ? <a href={"/jogador/" + profile.username} aria-label={"Ver perfil de " + label}>↗</a> : <span className="clan-profile-private">•</span>}</article>; })}{members.length === 0 && <p className="clans-activity-empty">Este clã ainda não tem integrantes listados.</p>}</div></section>
          <section className="clan-detail-panel"><div className="eyebrow">HISTÓRICO</div><h2>ÚLTIMAS <span>ATIVIDADES.</span></h2><div className="clan-detail-history">{activities.map(item => <article key={item.id}><span>{item.activity_type === "clan_founded" ? "🛡️" : item.activity_type === "member_joined" ? "⚡" : "🎖️"}</span><div><b>{item.actor_id ? nameOf(item.actor_id) : "Jogador LOOTIX"}</b><p>{activityText(item)}</p><small>{new Date(item.created_at).toLocaleString("pt-BR")}</small></div>{Number(item.metadata?.xp || 0) > 0 && <em>+{Number(item.metadata.xp)} XP</em>}</article>)}{activities.length === 0 && <p className="clans-activity-empty">O histórico aparecerá conforme o clã evoluir.</p>}</div></section>
        </div>
        <div className="clan-detail-footer"><a href="/clans">EXPLORAR OUTROS CLÃS ↗</a>{member?.role === "owner" && <a href="/clans">GERENCIAR MEU CLÃ ↗</a>}</div>
      </>}
    </section>
    <footer className="catalog-footer">LOOTIX • Perfis comunitários de clãs, independentes dos sistemas oficiais da Epic Games.</footer>
  </main>;
}
