"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Cosmetic = { id: string; type: string; added_at: string };
const levelNames = ["Recruta", "Explorador", "Colecionador", "Caçador de Loot", "Veterano", "Elite", "Lenda", "Mestre da Ilha"];

export default function ProgressPage() {
  const router = useRouter();
  const [items, setItems] = useState<Cosmetic[]>([]);
  const [loading, setLoading] = useState(true);
  const [username, setUsername] = useState("");
  const [teamName, setTeamName] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.replace("/conta"); return; }
      const [{ data, error: itemError }, { data: profile }, { data: membership }] = await Promise.all([
        supabase.from("user_cosmetics").select("id,type,added_at").order("added_at", { ascending: false }),
        supabase.from("user_profiles").select("username").eq("user_id", user.id).maybeSingle(),
        supabase.from("community_team_members").select("team_id").eq("user_id", user.id).maybeSingle()
      ]);
      if (!active) return;
      if (itemError) setError("Não foi possível carregar seu progresso.");
      else setItems((data || []) as Cosmetic[]);
      setUsername(profile?.username || "");
      if (membership?.team_id) {
        const { data: team } = await supabase.from("community_teams").select("name,tag").eq("id", membership.team_id).maybeSingle();
        if (active && team) setTeamName("[" + team.tag + "] " + team.name);
      }
      setLoading(false);
    }
    load();
    return () => { active = false; };
  }, [router]);

  const stats = useMemo(() => {
    const xp = items.length * 100;
    const level = Math.floor(xp / 500) + 1;
    const within = xp % 500;
    const today = new Date().toLocaleDateString("en-CA");
    const todayCount = items.filter(item => new Date(item.added_at).toLocaleDateString("en-CA") === today).length;
    const types = new Set(items.map(item => item.type)).size;
    const weeklyCount = items.filter(item => {
      const d = new Date(item.added_at);
      const now = new Date();
      const start = new Date(now); start.setDate(now.getDate() - ((now.getDay() + 6) % 7)); start.setHours(0,0,0,0);
      return d >= start;
    }).length;
    return { xp, level, within, percent: Math.round(within / 500 * 100), todayCount, types, weeklyCount };
  }, [items]);

  const missions = [
    { icon: "🎒", title: "Primeiro loot do dia", desc: "Adicione pelo menos 1 item à coleção hoje.", progress: Math.min(stats.todayCount, 1), goal: 1, href: "/cosmeticos", done: stats.todayCount >= 1 },
    { icon: "⚡", title: "Ritmo de colecionador", desc: "Adicione 3 itens nesta semana.", progress: Math.min(stats.weeklyCount, 3), goal: 3, href: "/minha-colecao", done: stats.weeklyCount >= 3 },
    { icon: "🧩", title: "Coleção diversificada", desc: "Tenha itens de 3 categorias diferentes.", progress: Math.min(stats.types, 3), goal: 3, href: "/minha-colecao", done: stats.types >= 3 }
  ];

  return <main className="profile-page progress-page">
    <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/minha-colecao">COLEÇÃO</a><a href="/desafios">DESAFIOS</a><a href="/ranking">RANKING</a></div></header>
    <section className="progress-hero"><div className="eyebrow">SUA JORNADA NA LOOTIX</div><h1>SUBA DE <span>NÍVEL.</span></h1><p>Transforme sua coleção em progresso. Cada cosmético cadastrado vale 100 XP para seu nível de colecionador.</p>
      {loading ? <div className="catalog-state">CARREGANDO PROGRESSO...</div> : error ? <p role="alert">{error}</p> : <div className="progress-level-card"><div className="progress-level-icon">🏆</div><div className="progress-level-info"><div className="progress-level-top"><span>NÍVEL {stats.level} · {levelNames[Math.min(levelNames.length - 1, Math.floor((stats.level - 1) / 2))]}</span><b>{stats.xp.toLocaleString("pt-BR")} XP</b></div><div className="progress-xp-track"><i style={{ width: stats.percent + "%" }}/></div><small>{stats.within} / 500 XP para o próximo nível</small></div></div>}
      {!loading && <div className="progress-stats"><div><b>{items.length}</b><span>ITENS CADASTRADOS</span></div><div><b>{stats.types}</b><span>CATEGORIAS</span></div><div><b>{stats.weeklyCount}</b><span>ITENS ESTA SEMANA</span></div></div>}
    </section>
    {!loading && !error && <>
      <section className="progress-missions"><div className="eyebrow">OBJETIVOS ATIVOS</div><h2>MISSÕES <span>DA JORNADA.</span></h2><p className="progress-subtitle">Metas simples para explorar os recursos da comunidade no seu ritmo.</p><div className="progress-mission-grid">{missions.map(mission => <article className={"progress-mission " + (mission.done ? "completed" : "")} key={mission.title}><div className="progress-mission-icon">{mission.icon}</div><div className="progress-mission-state">{mission.done ? "✓ CONCLUÍDA" : "EM ANDAMENTO"}</div><h3>{mission.title}</h3><p>{mission.desc}</p><div className="achievement-progress-label"><span>{mission.progress}/{mission.goal}</span><b>{Math.round(mission.progress / mission.goal * 100)}%</b></div><div className="achievement-progress"><i style={{ width: Math.round(mission.progress / mission.goal * 100) + "%" }}/></div><a href={mission.href}>CONTINUAR →</a></article>)}</div></section>
      <section className="progress-next"><div><div className="eyebrow">SEU ESQUADRÃO</div><h2>{teamName || "AINDA SEM EQUIPE"}</h2><p>{teamName ? "Entre no chat e combine sua próxima partida." : "Encontre jogadores e monte seu próprio esquadrão."}</p></div><a href={teamName ? "/equipes" : "/equipes"}>{teamName ? "VER EQUIPE →" : "ENCONTRAR EQUIPE →"}</a></section>
      <section className="progress-links"><a href="/conquistas">🏅 VER CONQUISTAS</a><a href="/ranking">🏆 DISPUTAR O RANKING</a><a href="/comparar">⚔️ COMPARAR COLEÇÕES</a><a href="/novidades">📡 VER NOVIDADES</a></section>
    </>}
    <footer className="catalog-footer">LOOTIX • XP e níveis são uma pontuação comunitária independente, sem vínculo com níveis ou recompensas oficiais do Fortnite.</footer>
  </main>;
}
