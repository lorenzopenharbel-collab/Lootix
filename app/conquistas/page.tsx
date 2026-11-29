"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type OwnedItem = { id: string; type: string; name: string };

const achievements = [
  { id: "first", icon: "🌱", title: "Primeiro Loot", desc: "Adicione seu primeiro cosmético à coleção.", goal: 1, score: (items: OwnedItem[]) => items.length },
  { id: "ten", icon: "🎒", title: "Colecionador Iniciante", desc: "Cadastre 10 cosméticos.", goal: 10, score: (items: OwnedItem[]) => items.length },
  { id: "twentyfive", icon: "💎", title: "Caçador de Raridades", desc: "Cadastre 25 cosméticos.", goal: 25, score: (items: OwnedItem[]) => items.length },
  { id: "fifty", icon: "🔥", title: "Mestre do Loot", desc: "Cadastre 50 cosméticos.", goal: 50, score: (items: OwnedItem[]) => items.length },
  { id: "hundred", icon: "👑", title: "Lenda da Ilha", desc: "Cadastre 100 cosméticos.", goal: 100, score: (items: OwnedItem[]) => items.length },
  { id: "categories3", icon: "🧩", title: "Versátil", desc: "Tenha itens de 3 categorias diferentes.", goal: 3, score: (items: OwnedItem[]) => new Set(items.map(item => item.type)).size },
  { id: "categories5", icon: "🌈", title: "Coleção Completa", desc: "Tenha itens de 5 categorias diferentes.", goal: 5, score: (items: OwnedItem[]) => new Set(items.map(item => item.type)).size },
  { id: "skins10", icon: "🧥", title: "Estilista de Batalha", desc: "Cadastre 10 skins.", goal: 10, score: (items: OwnedItem[]) => items.filter(item => item.type === "outfit").length },
  { id: "emotes10", icon: "🕺", title: "Rei da Festa", desc: "Cadastre 10 emotes.", goal: 10, score: (items: OwnedItem[]) => items.filter(item => item.type === "emote").length }
];

export default function AchievementsPage() {
  const router = useRouter();
  const [items, setItems] = useState<OwnedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.replace("/conta"); return; }
      const { data, error: dbError } = await supabase.from("user_cosmetics").select("id, type, name");
      if (!active) return;
      if (dbError) setError("Não foi possível carregar suas conquistas. Tente novamente.");
      else setItems((data || []) as OwnedItem[]);
      setLoading(false);
    }
    load();
    return () => { active = false; };
  }, [router]);

  const progress = useMemo(() => achievements.map(item => {
    const current = item.score(items);
    return { ...item, current, unlocked: current >= item.goal, percent: Math.min(100, Math.round(current / item.goal * 100)) };
  }), [items]);
  const unlocked = progress.filter(item => item.unlocked).length;

  useEffect(() => {
    if (loading || error) return;
    let active = true;
    async function notifyUnlocked() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || !active) return;
      const rows = progress.filter(item => item.unlocked).map(item => ({
        user_id: user.id,
        title: "Conquista desbloqueada!",
        message: `${item.title}: ${item.desc}`,
        kind: "achievement",
        href: "/conquistas",
        reference_key: `achievement:${item.id}`
      }));
      if (rows.length) {
        await supabase.from("user_notifications").upsert(rows, { onConflict: "user_id,reference_key", ignoreDuplicates: true });
      }
    }
    notifyUnlocked();
    return () => { active = false; };
  }, [progress, loading, error]);

  return <main className="profile-page achievements-page">
    <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/minha-colecao">MINHA COLEÇÃO</a><a href="/notificacoes">NOTIFICAÇÕES</a><a href="/ranking">RANKING</a><a href="/perfil">MEU PERFIL</a></div></header>
    <section className="achievements-hero">
      <div className="eyebrow">DESAFIOS DA COMUNIDADE</div>
      <h1>CONQUISTE<br/><span>SEU LUGAR.</span></h1>
      <p>Complete objetivos, aumente sua coleção e desbloqueie medalhas. Seu progresso é calculado automaticamente com os itens cadastrados na sua conta.</p>
      {!loading && <div className="achievement-summary"><strong>{unlocked}<small> / {progress.length}</small></strong><span>CONQUISTAS DESBLOQUEADAS</span><div className="achievement-summary-bar"><i style={{ width: (unlocked / progress.length * 100) + "%" }}/></div></div>}
    </section>
    {loading ? <div className="catalog-state">CARREGANDO SUAS CONQUISTAS...</div> : error ? <div className="catalog-state">{error}</div> : <section className="achievement-grid">
      {progress.map(item => <article className={"achievement-card " + (item.unlocked ? "unlocked" : "locked")} key={item.id}>
        <div className="achievement-icon">{item.unlocked ? item.icon : "🔒"}</div>
        <div className="achievement-status">{item.unlocked ? "DESBLOQUEADA" : "EM PROGRESSO"}</div>
        <h2>{item.title}</h2><p>{item.desc}</p>
        <div className="achievement-progress-label"><span>{Math.min(item.current, item.goal)} / {item.goal}</span><b>{item.percent}%</b></div>
        <div className="achievement-progress"><i style={{ width: item.percent + "%" }}/></div>
      </article>)}
    </section>}
    <div className="achievement-actions"><a href="/cosmeticos">EXPLORAR COSMÉTICOS →</a><a href="/minha-colecao">VER MINHA COLEÇÃO ↗</a></div>
    <footer className="catalog-footer">Conquistas calculadas a partir dos itens cadastrados na LOOTIX. Não representam recompensas oficiais do Fortnite.</footer>
  </main>;
}
