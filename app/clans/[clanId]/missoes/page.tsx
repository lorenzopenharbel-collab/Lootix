"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Clan = { id: string; owner_id: string; name: string; tag: string; xp: number };
type Mission = { id: string; team_id: string; title: string; description: string; target_count: number; reward_xp: number; created_by: string; created_at: string; ends_at: string; completed_at: string | null };
type Contribution = { id: string; mission_id: string; user_id: string; contributed_at: string };

export default function ClanMissionsPage() {
  const params = useParams<{ clanId: string }>();
  const clanId = params.clanId;
  const router = useRouter();
  const [clan, setClan] = useState<Clan | null>(null);
  const [missions, setMissions] = useState<Mission[]>([]);
  const [contributions, setContributions] = useState<Contribution[]>([]);
  const [userId, setUserId] = useState("");
  const [isMember, setIsMember] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [joiningMission, setJoiningMission] = useState("");
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [target, setTarget] = useState("5");
  const [reward, setReward] = useState("150");

  const refresh = useCallback(async () => {
    const [{ data: team }, { data: { user } }, { data: missionRows }] = await Promise.all([
      supabase.from("community_teams").select("id,owner_id,name,tag,xp").eq("id", clanId).maybeSingle(),
      supabase.auth.getUser(),
      supabase.from("community_team_missions").select("id,team_id,title,description,target_count,reward_xp,created_by,created_at,ends_at,completed_at").eq("team_id", clanId).order("created_at", { ascending: false }).limit(30)
    ]);
    setClan(team as Clan | null);
    const currentId = user?.id || "";
    setUserId(currentId);
    const [{ data: membership }, contributionResult] = await Promise.all([
      currentId ? supabase.from("community_team_members").select("id").eq("team_id", clanId).eq("user_id", currentId).maybeSingle() : Promise.resolve({ data: null }),
      missionRows?.length ? supabase.from("community_team_mission_contributions").select("id,mission_id,user_id,contributed_at").in("mission_id", missionRows.map(item => item.id)) : Promise.resolve({ data: [] })
    ]);
    setIsMember(Boolean(membership));
    setMissions((missionRows || []) as Mission[]);
    setContributions((contributionResult.data || []) as Contribution[]);
    setLoading(false);
  }, [clanId]);

  useEffect(() => { void refresh(); }, [refresh]);

  async function createMission(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!clan || clan.owner_id !== userId) return;
    setSaving(true); setError(""); setFeedback("");
    const { error: createError } = await supabase.from("community_team_missions").insert({
      team_id: clan.id,
      title: title.trim(),
      description: description.trim(),
      target_count: Number(target),
      reward_xp: Number(reward),
      created_by: userId
    });
    if (createError) setError("Não foi possível criar a missão. Confira os dados e tente novamente.");
    else {
      setTitle(""); setDescription(""); setTarget("5"); setReward("150"); setShowForm(false);
      setFeedback("MISSÃO PUBLICADA PARA O CLÃ!");
      await refresh();
    }
    setSaving(false);
  }

  async function contribute(mission: Mission) {
    if (!userId || !isMember) { router.push("/conta"); return; }
    setJoiningMission(mission.id); setError(""); setFeedback("");
    const { error: contributeError } = await supabase.from("community_team_mission_contributions").insert({
      mission_id: mission.id,
      user_id: userId
    });
    if (contributeError) {
      setError(contributeError.code === "23505" ? "Você já contribuiu para esta missão." : "Não foi possível registrar sua contribuição.");
    } else {
      setFeedback("CONTRIBUIÇÃO REGISTRADA! Confira o progresso do esquadrão.");
      await refresh();
    }
    setJoiningMission("");
  }

  const now = Date.now();
  const progressFor = (missionId: string) => contributions.filter(item => item.mission_id === missionId).length;
  const hasContributed = (missionId: string) => contributions.some(item => item.mission_id === missionId && item.user_id === userId);
  const isExpired = (mission: Mission) => new Date(mission.ends_at).getTime() <= now && !mission.completed_at;

  return <main className="catalog-page clan-missions-page">
    <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/clans">CLÃS</a><a href="/ranking">RANKING</a><a href="/clan-wars">CLAN WARS</a><a href="/perfil">MEU PERFIL</a></div></header>
    <section className="clan-missions-hero">
      <div className="eyebrow">LOOTIX CLANS • OBJETIVOS COLETIVOS</div>
      <h1>CLAN <span>MISSIONS.</span></h1>
      <p>{clan ? "[" + clan.tag + "] " + clan.name + " — cada contribuição aproxima o esquadrão da recompensa." : "Missões coletivas dos clãs LOOTIX."}</p>
      <div className="clan-missions-hero-actions"><a href={"/clans/" + clanId}>← VOLTAR AO PERFIL DO CLÃ</a>{clan?.owner_id === userId && <button onClick={() => setShowForm(value => !value)}>{showForm ? "FECHAR −" : "＋ CRIAR MISSÃO"}</button>}</div>
    </section>

    {error && <div className="teams-error" role="alert">{error}</div>}
    {feedback && <div className="clan-mission-feedback" role="status">{feedback}</div>}

    {showForm && clan?.owner_id === userId && <section className="clan-mission-create">
      <div className="eyebrow">NOVO OBJETIVO DO ESQUADRÃO</div><h2>DEFINA A <span>MISSÃO.</span></h2>
      <form onSubmit={createMission}>
        <label>TÍTULO DA MISSÃO<input value={title} onChange={event => setTitle(event.target.value)} minLength={4} maxLength={60} required placeholder="Ex.: Reunir o esquadrão"/></label>
        <label>DESCRIÇÃO<textarea value={description} onChange={event => setDescription(event.target.value)} maxLength={240} rows={3} placeholder="Explique o objetivo para os integrantes..."/></label>
        <div className="clan-mission-form-grid">
          <label>CONTRIBUIÇÕES NECESSÁRIAS<select value={target} onChange={event => setTarget(event.target.value)}>{["2","3","5","10","15","20","30","50"].map(value => <option key={value} value={value}>{value} jogadores</option>)}</select></label>
          <label>RECOMPENSA DO CLÃ<select value={reward} onChange={event => setReward(event.target.value)}>{["50","100","150","250","350","500"].map(value => <option key={value} value={value}>{value} XP</option>)}</select></label>
        </div>
        <p className="clan-mission-form-note">Cada integrante pode contribuir uma vez. Prazo padrão: 7 dias. Ao atingir a meta, o XP é creditado automaticamente ao clã.</p>
        <button type="submit" disabled={saving || title.trim().length < 4}>{saving ? "PUBLICANDO..." : "PUBLICAR MISSÃO →"}</button>
      </form>
    </section>}

    <section className="clan-missions-board">
      <div className="clan-missions-board-heading"><div><div className="eyebrow">OPERAÇÕES DO ESQUADRÃO</div><h2>QUADRO DE <span>MISSÕES.</span></h2></div><div className="clan-mission-summary"><b>{missions.filter(item => item.completed_at).length}</b><span>CONCLUÍDAS</span></div></div>
      {loading ? <div className="catalog-state">CARREGANDO MISSÕES...</div> : !clan ? <div className="teams-empty"><h3>CLÃ NÃO ENCONTRADO</h3><a href="/clans">VOLTAR AOS CLÃS</a></div> : missions.length === 0 ? <div className="clan-missions-empty"><span>🎯</span><b>NENHUMA MISSÃO ATIVA</b><p>O líder do clã pode publicar o primeiro objetivo coletivo.</p></div> : <div className="clan-missions-grid">{missions.map(mission => {
        const progress = progressFor(mission.id);
        const completed = Boolean(mission.completed_at);
        const expired = isExpired(mission);
        const percent = Math.min(100, Math.round(progress / mission.target_count * 100));
        const contributed = hasContributed(mission.id);
        return <article className={"clan-mission-card" + (completed ? " is-complete" : expired ? " is-expired" : "")} key={mission.id}>
          <div className="clan-mission-card-top"><span className="clan-mission-icon">{completed ? "🏆" : expired ? "⌛" : "🎯"}</span><span className={"clan-mission-status" + (completed ? " done" : expired ? " expired" : "")}>{completed ? "CONCLUÍDA" : expired ? "ENCERRADA" : "EM ANDAMENTO"}</span></div>
          <h3>{mission.title}</h3><p>{mission.description || "Objetivo coletivo do esquadrão."}</p>
          <div className="clan-mission-progress-label"><b>{progress} / {mission.target_count}</b><span>CONTRIBUIÇÕES</span></div>
          <div className="clan-mission-progress-track"><i style={{ width: percent + "%" }}/></div>
          <div className="clan-mission-reward"><span>RECOMPENSA DO CLÃ</span><b>＋{mission.reward_xp} XP</b></div>
          <div className="clan-mission-deadline">{completed ? "Concluída em " + new Date(mission.completed_at as string).toLocaleDateString("pt-BR") : "Prazo: " + new Date(mission.ends_at).toLocaleDateString("pt-BR")}</div>
          {completed ? <div className="clan-mission-contributed">XP CREDITADO AO CLÃ ✓</div> : contributed ? <div className="clan-mission-contributed">✓ VOCÊ JÁ CONTRIBUIU</div> : <button className="clan-mission-contribute" disabled={(Boolean(userId) && !isMember) || expired || joiningMission === mission.id} onClick={() => void contribute(mission)}>{joiningMission === mission.id ? "REGISTRANDO..." : !userId ? "ENTRAR PARA CONTRIBUIR" : !isMember ? "APENAS INTEGRANTES" : "CONTRIBUIR ⚡"}</button>}
        </article>;
      })}</div>}
    </section>
    <footer className="catalog-footer">LOOTIX • Missões comunitárias. Contribuições representam participação na comunidade, não estatísticas verificadas pela Epic Games.</footer>
  </main>;
}
