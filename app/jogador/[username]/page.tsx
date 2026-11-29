"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Profile = { user_id: string; username: string; display_name: string; bio: string; is_public: boolean; avatar_url?: string | null };
type Cosmetic = { id: string; name: string; type: string; rarity: string | null; image_url: string | null };

const labels: Record<string, string> = { outfit: "Skins", pickaxe: "Picaretas", backpack: "Acessórios", glider: "Asas-deltas", emote: "Emotes", wrap: "Envelopamentos", other: "Outros" };

export default function PublicPlayerPage() {
  const params = useParams<{ username: string }>();
  const username = decodeURIComponent(params.username || "").toLowerCase();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [items, setItems] = useState<Cosmetic[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const xp = items.length * 100;
  const level = Math.floor(xp / 500) + 1;
  const categories = new Set(items.map(item => item.type)).size;
  const rank = items.length >= 100 ? { name: "Lenda do Loot", icon: "👑", tone: "legend" } : items.length >= 50 ? { name: "Mestre Colecionador", icon: "💎", tone: "master" } : items.length >= 20 ? { name: "Caçador de Loot", icon: "🏆", tone: "hunter" } : items.length >= 5 ? { name: "Explorador", icon: "⚡", tone: "explorer" } : { name: "Recruta", icon: "🎮", tone: "recruit" };
  const badges = [
    { id: "first", icon: "🌱", name: "Primeiro Loot", unlocked: items.length >= 1 },
    { id: "ten", icon: "🎒", name: "Colecionador", unlocked: items.length >= 10 },
    { id: "twentyfive", icon: "💎", name: "Caçador de Raridades", unlocked: items.length >= 25 },
    { id: "fifty", icon: "🔥", name: "Mestre do Loot", unlocked: items.length >= 50 },
    { id: "hundred", icon: "👑", name: "Lenda da Ilha", unlocked: items.length >= 100 },
    { id: "categories", icon: "🧩", name: "Versátil", unlocked: categories >= 3 },
    { id: "skins", icon: "🧥", name: "Estilista", unlocked: items.filter(item => item.type === "outfit").length >= 10 },
    { id: "emotes", icon: "🕺", name: "Rei da Festa", unlocked: items.filter(item => item.type === "emote").length >= 10 }
  ];
  const unlockedBadges = badges.filter(badge => badge.unlocked);

  useEffect(() => {
    let active = true;
    async function load() {
      const { data } = await supabase.from("user_profiles").select("user_id, username, display_name, bio, is_public, avatar_url").eq("username", username).eq("is_public", true).maybeSingle();
      if (!active) return;
      if (!data) { setNotFound(true); setLoading(false); return; }
      setProfile(data as Profile);
      const { data: cosmetics } = await supabase.from("user_cosmetics").select("id, name, type, rarity, image_url").eq("user_id", data.user_id).order("added_at", { ascending: false });
      if (!active) return;
      setItems((cosmetics || []) as Cosmetic[]);
      setLoading(false);
    }
    if (username) load();
    return () => { active = false; };
  }, [username]);

  if (loading) return <main className="profile-page"><div className="catalog-state">CARREGANDO JOGADOR...</div></main>;
  if (notFound || !profile) return <main className="profile-page"><header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a></header><section className="profile-settings"><div className="eyebrow">JOGADOR NÃO ENCONTRADO</div><h1>PERFIL<br/><span>INDISPONÍVEL.</span></h1><p>Este perfil não existe ou está privado.</p><a className="account-submit profile-back" href="/">VOLTAR AO LOOTIX →</a></section></main>;

  return <main className="profile-page">
    <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/cosmeticos">CATÁLOGO</a><a href="/conta">CRIAR CONTA</a></div></header>
    <section className="public-player-hero">
      <div className={"player-avatar avatar-frame-" + rank.tone}>{profile.avatar_url ? <img src={profile.avatar_url} alt={"Avatar de " + (profile.display_name || profile.username)}/> : <span>🎮</span>}</div><div><div className="eyebrow">JOGADOR DA COMUNIDADE LOOTIX</div><h1>{profile.display_name || profile.username}</h1><p className="player-handle">@{profile.username}</p><div className={"player-title title-" + rank.tone}>{rank.icon} TÍTULO DESBLOQUEADO: {rank.name.toUpperCase()}</div>{profile.bio && <p>{profile.bio}</p>}</div>
      <div className="player-total"><strong>{items.length}</strong><span>ITENS NA COLEÇÃO</span><div className="player-level-mini">NÍVEL {level} · {xp.toLocaleString("pt-BR")} XP</div></div>
    </section>
    <section className="player-achievement-strip"><div className={"player-rank-emblem rank-" + rank.tone}><span>{rank.icon}</span><div><small>PATENTE DA COMUNIDADE</small><strong>{rank.name}</strong></div></div><div className="player-stat-chip"><b>{categories}</b><span>CATEGORIAS</span></div><div className="player-stat-chip"><b>{level}</b><span>NÍVEL LOOTIX</span></div><div className="player-stat-chip"><b>{xp.toLocaleString("pt-BR")}</b><span>XP TOTAL</span></div></section>
    <section className="public-badges-section"><div className="public-badges-heading"><div><div className="eyebrow">VITRINE DE CONQUISTAS</div><h2>MEDALHAS <span>DESBLOQUEADAS.</span></h2></div><b>{unlockedBadges.length}/{badges.length}</b></div><div className="public-badges-grid">{badges.map(badge => <div key={badge.id} className={"public-badge " + (badge.unlocked ? "earned" : "unearned")} title={badge.name}><span>{badge.unlocked ? badge.icon : "🔒"}</span><small>{badge.name}</small></div>)}</div></section>
    <section className="public-collection-heading"><div><div className="eyebrow">INVENTÁRIO COMPARTILHADO</div><h2>COLEÇÃO DO<br/><span>JOGADOR.</span></h2></div><p>Itens adicionados manualmente pelo jogador. A LOOTIX não sincroniza com a conta Epic Games.</p></section>
    {items.length === 0 ? <div className="catalog-state">Este jogador ainda não adicionou itens à coleção.</div> : <section className="cosmetic-grid">{items.map(item => <article className="cosmetic-card" key={item.id}><div className="cosmetic-art">{item.image_url ? <img src={item.image_url} alt={item.name} loading="lazy"/> : <span>🎮</span>}</div><div className="cosmetic-info"><span className="rarity-label">{labels[item.type] || item.rarity || "Cosmético"}</span><h3 title={item.name}>{item.name}</h3>{item.rarity && <small>{item.rarity}</small>}</div></article>)}</section>}
    <footer className="catalog-footer">Perfil público criado na LOOTIX • Projeto independente de fãs.</footer>
  </main>;
}
