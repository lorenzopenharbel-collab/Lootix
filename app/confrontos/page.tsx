"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Team = { id: string; name: string; tag: string; region: string; owner_id: string };
type Membership = { team_id: string; user_id: string; role: "owner" | "member" };
type Challenge = {
  id: string; challenger_team_id: string; challenged_team_id: string; created_by: string;
  message: string; scheduled_for: string | null; status: "pending" | "accepted" | "declined";
  created_at: string; responded_at: string | null; challenger_score: number | null;
  challenged_score: number | null; result_status: "not_submitted" | "pending_confirmation" | "confirmed" | "disputed";
  result_submitted_by: string | null; result_submitted_at: string | null;
  result_confirmed_at: string | null; winner_team_id: string | null;
};

export default function TeamShowdownsPage() {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [teams, setTeams] = useState<Team[]>([]);
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [selectedTeam, setSelectedTeam] = useState("");
  const [opponent, setOpponent] = useState("");
  const [message, setMessage] = useState("");
  const [scheduledFor, setScheduledFor] = useState("");
  const [scores, setScores] = useState<Record<string, { challenger: string; challenged: string }>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState("");

  async function refresh() {
    const [{ data: teamRows }, { data: memberRows }, { data: challengeRows }] = await Promise.all([
      supabase.from("community_teams").select("id,name,tag,region,owner_id").order("name"),
      supabase.from("community_team_members").select("team_id,user_id,role"),
      supabase.from("community_team_challenges").select("*").order("created_at", { ascending: false }).limit(100)
    ]);
    setTeams((teamRows || []) as Team[]);
    setMemberships((memberRows || []) as Membership[]);
    setChallenges((challengeRows || []) as Challenge[]);
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.replace("/conta"); return; }
      if (!active) return;
      setUserId(user.id);
      await refresh();
    }
    void load();
    return () => { active = false; };
  }, [router]);

  const myOwnedTeams = useMemo(() => memberships.filter(m => m.user_id === userId && m.role === "owner").map(m => teams.find(t => t.id === m.team_id)).filter((t): t is Team => Boolean(t)), [memberships, teams, userId]);
  const myTeamIds = memberships.filter(m => m.user_id === userId).map(m => m.team_id);
  const availableOpponents = teams.filter(t => !myTeamIds.includes(t.id) && (!selectedTeam || t.region === (teams.find(x => x.id === selectedTeam)?.region || t.region)));
  const teamName = (id: string) => { const t = teams.find(x => x.id === id); return t ? "[" + t.tag + "] " + t.name : "Equipe"; };
  const isOwner = (id: string) => memberships.some(m => m.team_id === id && m.user_id === userId && m.role === "owner");
  const incoming = challenges.filter(c => myTeamIds.includes(c.challenged_team_id));
  const outgoing = challenges.filter(c => myTeamIds.includes(c.challenger_team_id));
  const history = challenges.filter(c => c.result_status === "confirmed" || c.result_status === "disputed");

  async function sendChallenge(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!userId || !selectedTeam || !opponent) return;
    setSaving(true); setFeedback("");
    const { error } = await supabase.from("community_team_challenges").insert({
      challenger_team_id: selectedTeam, challenged_team_id: opponent, created_by: userId,
      message: message.trim(), scheduled_for: scheduledFor ? new Date(scheduledFor).toISOString() : null
    });
    if (error) setFeedback("Não foi possível enviar. Verifique se você é o líder da equipe.");
    else { setFeedback("Desafio enviado! A outra equipe poderá aceitar ou recusar."); setMessage(""); setScheduledFor(""); setOpponent(""); await refresh(); }
    setSaving(false);
  }

  async function respond(challenge: Challenge, status: "accepted" | "declined") {
    const { error } = await supabase.from("community_team_challenges").update({ status, responded_at: new Date().toISOString() }).eq("id", challenge.id).eq("status", "pending");
    if (error) setFeedback("Não foi possível atualizar o desafio. Atualize a página e tente novamente.");
    else { setFeedback(status === "accepted" ? "Confronto confirmado!" : "Desafio recusado."); await refresh(); }
  }

  async function submitScore(challenge: Challenge) {
    const value = scores[challenge.id] || { challenger: "", challenged: "" };
    const challengerScore = Number(value.challenger);
    const challengedScore = Number(value.challenged);
    if (value.challenger === "" || value.challenged === "" || !Number.isInteger(challengerScore) || !Number.isInteger(challengedScore) || challengerScore < 0 || challengedScore < 0 || challengerScore > 999 || challengedScore > 999) {
      setFeedback("Informe dois placares inteiros entre 0 e 999."); return;
    }
    const winner = challengerScore > challengedScore ? challenge.challenger_team_id : challengedScore > challengerScore ? challenge.challenged_team_id : null;
    setSaving(true);
    const { error } = await supabase.from("community_team_challenges").update({
      challenger_score: challengerScore, challenged_score: challengedScore, result_status: "pending_confirmation",
      result_submitted_by: userId, result_submitted_at: new Date().toISOString(), winner_team_id: winner
    }).eq("id", challenge.id).eq("result_status", "not_submitted");
    if (error) setFeedback("Não foi possível registrar o placar. Apenas o líder da equipe desafiante pode enviá-lo.");
    else { setFeedback("Placar enviado para confirmação da equipe adversária."); await refresh(); }
    setSaving(false);
  }

  async function confirmScore(challenge: Challenge, confirm: boolean) {
    setSaving(true);
    const { error } = await supabase.from("community_team_challenges").update({
      result_status: confirm ? "confirmed" : "disputed",
      result_confirmed_at: confirm ? new Date().toISOString() : null
    }).eq("id", challenge.id).eq("result_status", "pending_confirmation");
    if (error) setFeedback("Não foi possível confirmar o resultado. Somente o líder adversário pode responder.");
    else { setFeedback(confirm ? "Resultado confirmado e adicionado ao histórico!" : "Resultado contestado. As equipes devem combinar a correção."); await refresh(); }
    setSaving(false);
  }

  function renderCard(c: Challenge, side: "incoming" | "outgoing") {
    const challengerOwner = isOwner(c.challenger_team_id);
    const challengedOwner = isOwner(c.challenged_team_id);
    const score = scores[c.id] || { challenger: "", challenged: "" };
    return <article className="showdown-card" key={c.id}>
      <div className="showdown-vs"><b>{teamName(c.challenger_team_id)}</b><span>VS</span><b>{teamName(c.challenged_team_id)}</b></div>
      <p>{c.message || (side === "incoming" ? "A equipe desafiou vocês para um confronto!" : "Desafio enviado pela sua equipe.")}</p>
      {c.scheduled_for && <small>HORÁRIO SUGERIDO: {new Date(c.scheduled_for).toLocaleString("pt-BR")}</small>}
      {c.status === "pending" ? <div className="showdown-card-bottom"><span className="showdown-status pending">AGUARDANDO RESPOSTA</span>{side === "incoming" && <div><button disabled={saving} onClick={() => void respond(c,"accepted")}>ACEITAR</button><button className="decline" disabled={saving} onClick={() => void respond(c,"declined")}>RECUSAR</button></div>}</div> :
      c.status === "declined" ? <span className="showdown-status declined">RECUSADO</span> :
      <div className="showdown-result">
        {c.challenger_score !== null && c.challenged_score !== null && <div className="showdown-score"><b>{c.challenger_score}</b><span>PLACAR</span><b>{c.challenged_score}</b></div>}
        {c.result_status === "not_submitted" && challengerOwner && <div className="showdown-score-form">
          <strong>REGISTRAR RESULTADO</strong>
          <div><label>{teamName(c.challenger_team_id)}<input aria-label="Placar equipe desafiante" type="number" min="0" max="999" value={score.challenger} onChange={e => setScores(prev => ({...prev,[c.id]:{...score,challenger:e.target.value}}))}/></label><label>{teamName(c.challenged_team_id)}<input aria-label="Placar equipe desafiada" type="number" min="0" max="999" value={score.challenged} onChange={e => setScores(prev => ({...prev,[c.id]:{...score,challenged:e.target.value}}))}/></label></div>
          <button disabled={saving} onClick={() => void submitScore(c)}>ENVIAR PLACAR PARA CONFIRMAÇÃO</button>
        </div>}
        {c.result_status === "pending_confirmation" && <div className="showdown-card-bottom"><span className="showdown-status pending">PLACAR AGUARDANDO CONFIRMAÇÃO</span>{challengedOwner && <div><button disabled={saving} onClick={() => void confirmScore(c,true)}>CONFIRMAR</button><button className="decline" disabled={saving} onClick={() => void confirmScore(c,false)}>CONTESTAR</button></div>}</div>}
        {c.result_status === "confirmed" && <div className="showdown-confirmed"><span className="showdown-status accepted">RESULTADO CONFIRMADO</span><b>{c.winner_team_id ? "VENCEDOR: " + teamName(c.winner_team_id) : "EMPATE"}</b></div>}
        {c.result_status === "disputed" && <span className="showdown-status declined">RESULTADO CONTESTADO — AGUARDANDO ACORDO</span>}
      </div>}
    </article>;
  }

  return <main className="catalog-page showdown-page">
    <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/clans">CLÃS</a><a href="/equipes">EQUIPES</a><a href="/ranking">RANKING</a><a href="/eventos">EVENTOS</a><a href="/configuracoes">TEMA</a></div></header>
    <section className="showdown-hero"><div className="eyebrow">LOOTIX CLAN WARS • RIVALIDADES DA COMUNIDADE</div><h1>DESAFIE OUTRO <span>CLÃ.</span></h1><p>Organize confrontos entre clãs, registre os resultados combinados e construa o histórico das rivalidades LOOTIX.</p><div className="showdown-stats"><div><b>{challenges.length}</b><span>DESAFIOS REGISTRADOS</span></div><div><b>{history.filter(c => c.result_status === "confirmed").length}</b><span>RESULTADOS CONFIRMADOS</span></div><a href="#desafios">VER DESAFIOS ↓</a></div></section>
    {feedback && <div className="showdown-feedback" role="status">{feedback}</div>}
    <section className="showdown-create"><div><div className="eyebrow">LÍDERES DE EQUIPE</div><h2>LANÇAR UMA <span>GUERRA.</span></h2><p>Escolha uma de suas equipes e convide um esquadrão da mesma região.</p></div>
      {myOwnedTeams.length === 0 ? <div className="showdown-empty">Você precisa ser líder de uma equipe para enviar desafios. <a href="/equipes">Criar ou encontrar equipe →</a></div> :
      <form onSubmit={sendChallenge}>
        <label>SUA EQUIPE<select value={selectedTeam} onChange={e => {setSelectedTeam(e.target.value);setOpponent("");}} required><option value="">Selecione sua equipe</option>{myOwnedTeams.map(t => <option key={t.id} value={t.id}>[{t.tag}] {t.name} • {t.region}</option>)}</select></label>
        <label>ADVERSÁRIO<select value={opponent} onChange={e => setOpponent(e.target.value)} required disabled={!selectedTeam}><option value="">Escolha a equipe rival</option>{availableOpponents.map(t => <option key={t.id} value={t.id}>[{t.tag}] {t.name} • {t.region}</option>)}</select></label>
        <label>DATA E HORÁRIO (OPCIONAL)<input type="datetime-local" value={scheduledFor} onChange={e => setScheduledFor(e.target.value)} min={new Date().toISOString().slice(0,16)}/></label>
        <label>MENSAGEM PARA A EQUIPE<textarea value={message} onChange={e => setMessage(e.target.value)} maxLength={240} rows={3} placeholder="Vamos marcar um confronto justo e divertido..."/></label>
        <button type="submit" disabled={saving || !selectedTeam || !opponent}>{saving ? "ENVIANDO..." : "⚔ ENVIAR DESAFIO →"}</button>
      </form>}
    </section>
    <section className="showdown-board" id="desafios"><div className="eyebrow">CENTRAL DE CONFRONTOS</div><h2>SEUS <span>DESAFIOS.</span></h2>
      {loading ? <div className="catalog-state">CARREGANDO DESAFIOS...</div> : <>
        <h3>RECEBIDOS</h3>{incoming.length === 0 ? <p className="showdown-muted">Nenhum desafio recebido por enquanto.</p> : <div className="showdown-list">{incoming.map(c => renderCard(c,"incoming"))}</div>}
        <h3>ENVIADOS</h3>{outgoing.length === 0 ? <p className="showdown-muted">Você ainda não enviou desafios.</p> : <div className="showdown-list">{outgoing.map(c => renderCard(c,"outgoing"))}</div>}
        <h3>HISTÓRICO DE PARTIDAS</h3>{history.length === 0 ? <p className="showdown-muted">Os resultados confirmados aparecerão aqui.</p> : <div className="showdown-list">{history.map(c => renderCard(c,myTeamIds.includes(c.challenged_team_id) ? "incoming" : "outgoing"))}</div>}
      </>}
    </section>
    <footer className="catalog-footer">LOOTIX • Confrontos comunitários, organizados pelos próprios jogadores. Não são torneios oficiais da Epic Games.</footer>
  </main>;
}
