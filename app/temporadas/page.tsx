"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Item = { id: string; type: string; added_at: string };
const rewards = [
  { level: 1, icon: "🪙", name: "Emblema de chegada", detail: "Primeiro passo na temporada" },
  { level: 2, icon: "⚡", name: "Faísca de XP", detail: "Marca de progresso" },
  { level: 3, icon: "🎒", name: "Loot inicial", detail: "Título: Explorador" },
  { level: 5, icon: "🧊", name: "Moldura congelada", detail: "Destaque para seu perfil" },
  { level: 8, icon: "💎", name: "Cristal raro", detail: "Emblema especial" },
  { level: 10, icon: "👑", name: "Coroa LOOTIX", detail: "Título: Veterano da Ilha" },
  { level: 15, icon: "🔥", name: "Chama lendária", detail: "Emblema de temporada" },
  { level: 20, icon: "🏆", name: "Lenda da Temporada", detail: "Título exclusivo LOOTIX" }
];

export default function SeasonsPage() {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.replace("/conta"); return; }
      const { data, error: loadError } = await supabase.from("user_cosmetics").select("id,type,added_at").order("added_at", { ascending: false });
      if (!active) return;
      if (loadError) setError("Não foi possível carregar seu progresso da temporada.");
      else setItems((data || []) as Item[]);
      setLoading(false);
    }
    load();
    return () => { active = false; };
  }, [router]);

  const stats = useMemo(() => {
    const xp = items.length * 100;
    const level = Math.min(20, Math.floor(xp / 250) + 1);
    const within = xp % 250;
    const weekly = items.filter(item => {
      const d = new Date(item.added_at);
      const now = new Date();
      const start = new Date(now);
      start.setDate(now.getDate() - ((now.getDay() + 6) % 7));
      start.setHours(0, 0, 0, 0);
      return d >= start;
    }).length;
    const categories = new Set(items.map(item => item.type)).size;
    return { xp, level, within, percent: level >= 20 ? 100 : Math.round(within / 250 * 100), weekly, categories };
  }, [items]);

  const missions = [
    { icon: "🎒", title: "Abasteça o inventário", desc: "Cadastre 1 cosmético na sua coleção.", progress: Math.min(items.length, 1), goal: 1, xp: 100 },
    { icon: "⚡", title: "Ritmo acelerado", desc: "Cadastre 3 itens nesta semana.", progress: Math.min(stats.weekly, 3), goal: 3, xp: 150 },
    { icon: "🧩", title: "Coleção versátil", desc: "Tenha itens de 3 categorias diferentes.", progress: Math.min(stats.categories, 3), goal: 3, xp: 200 }
  ];
  return <main className="profile-page season-page">
    <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/progresso">PROGRESSO</a><a href="/desafios">DESAFIOS</a><a href="/conquistas">CONQUISTAS</a><a href="/temporadas/historico">HISTÓRICO</a><a href="/liga">LIGA LOOTIX</a></div></header>
    <section className="season-hero"><div className="season-orbit season-orbit-a"/><div className="season-orbit season-orbit-b"/><div className="eyebrow">LOOTIX ORIGINAL • TEMPORADA 01</div><h1>ASCENSÃO <span>DA ILHA.</span></h1><p>Uma jornada comunitária de 20 níveis. Complete objetivos, evolua sua coleção e desbloqueie recompensas de perfil.</p><div className="season-status"><span>✦ TEMPORADA INAUGURAL</span><b>20 NÍVEIS • RECOMPENSAS LOOTIX</b></div></section>
    <section className="season-history-teaser"><div><div className="eyebrow">PRÓXIMAS JORNADAS</div><h2>SEU LEGADO <span>CONTINUA.</span></h2><p>Veja a linha do tempo das temporadas e acompanhe o arquivo da comunidade.</p></div><a href="/temporadas/historico">ABRIR HISTÓRICO ↗</a></section>
    {loading ? <div className="catalog-state">CARREGANDO PASSE...</div> : error ? <p className="catalog-state" role="alert">{error}</p> : <>
      <section className="season-progress"><div className="eyebrow"><a href="/liga">⚔️ ABRIR LIGA COMPETITIVA →</a></div><div className="season-progress-top"><div><div className="eyebrow">SEU PASSE</div><h2>NÍVEL {stats.level} <span>/ 20</span></h2></div><div className="season-xp"><b>{stats.xp.toLocaleString("pt-BR")}</b><small>XP LOOTIX</small></div></div><div className="season-track"><i style={{ width: stats.percent + "%" }}/></div><div className="season-progress-foot"><span>{stats.level >= 20 ? "PASSE COMPLETO!" : stats.within + " / 250 XP para o próximo nível"}</span><span>{items.length} itens na coleção</span></div></section>
      <section className="season-missions"><div className="eyebrow">OBJETIVOS DA TEMPORADA</div><h2>MISSÕES <span>ATIVAS.</span></h2><div className="season-mission-grid">{missions.map(m => { const done = m.progress >= m.goal; return <article className={"season-mission " + (done ? "done" : "")} key={m.title}><div className="season-mission-top"><span>{m.icon}</span><b>{done ? "CONCLUÍDA" : "+" + m.xp + " XP"}</b></div><h3>{m.title}</h3><p>{m.desc}</p><div className="season-mission-meter"><i style={{ width: (m.progress / m.goal * 100) + "%" }}/></div><small>{m.progress} / {m.goal}</small></article>; })}</div></section>
      <section className="season-rewards"><div className="eyebrow">TRILHA DE RECOMPENSAS</div><h2>SEU LOOT <span>ESPERA.</span></h2><p className="season-reward-note">Recompensas conceituais da plataforma LOOTIX; não são itens oficiais nem concedem conteúdo dentro do Fortnite.</p><div className="season-reward-grid">{rewards.map(r => { const unlocked = stats.level >= r.level; return <article className={"season-reward " + (unlocked ? "unlocked" : "locked")} key={r.level}><div className="season-reward-icon">{unlocked ? r.icon : "🔒"}</div><small>NÍVEL {r.level}</small><h3>{r.name}</h3><p>{r.detail}</p><span>{unlocked ? "DESBLOQUEADA" : "BLOQUEADA"}</span></article>; })}</div></section>
    </>}
    <div className="season-links"><a href="/progresso">MEU PROGRESSO ↗</a><a href="/cosmeticos">ADICIONAR COSMÉTICOS ↗</a><a href="/conquistas">VER CONQUISTAS ↗</a><a href="/temporadas/historico">HISTÓRICO DE TEMPORADAS ↗</a></div>
    <footer className="catalog-footer">LOOTIX • Passe comunitário independente. XP e recompensas são exclusivos da plataforma e não representam o passe oficial do Fortnite.</footer>
  </main>;
}
