"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Profile = { user_id: string; username: string; display_name: string; bio: string; is_public: boolean; avatar_url?: string | null; profile_theme?: string; banner_style?: string; showcase_cosmetic_ids?: string[] };
type Cosmetic = { id: string; name: string; type: string; rarity: string | null; image_url: string | null };
type EquippedReward = { reward_kind: string; reward_id: string };

const labels: Record<string, string> = { outfit: "Skins", pickaxe: "Picaretas", backpack: "Acessórios", glider: "Asas-deltas", emote: "Emotes", wrap: "Envelopamentos", other: "Outros" };

export default function PublicPlayerPage() {
  const params = useParams<{ username: string }>();
  const username = decodeURIComponent(params.username || "").toLowerCase();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [items, setItems] = useState<Cosmetic[]>([]);
  const [showcase, setShowcase] = useState<Cosmetic[]>([]);
  const [equipped, setEquipped] = useState<EquippedReward[]>([]);
  const [loading, setLoading] = useState(true);\n  const [shareMessage, setShareMessage] = useState("");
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
  const equippedFrame = equipped.find(row => row.reward_kind === "MOLDURA");
  const equippedDetails = equipped.map(row => ({ ...row, ...([{"id":"starter","kind":"EMBLEMA","icon":"🪙","name":"Emblema de Chegada"},{"id":"explorer","kind":"TÍTULO","icon":"🎒","name":"Explorador"},{"id":"ice-frame","kind":"MOLDURA","icon":"🧊","name":"Moldura Congelada"},{"id":"crystal","kind":"EMBLEMA","icon":"💎","name":"Cristal Raro"},{"id":"veteran","kind":"TÍTULO","icon":"👑","name":"Veterano da Ilha"},{"id":"versatile","kind":"EMBLEMA","icon":"🌈","name":"Coleção Versátil"},{"id":"legend","kind":"TÍTULO","icon":"🏆","name":"Lenda da Temporada"},{"id":"flame","kind":"EMBLEMA","icon":"🔥","name":"Chama Lendária"},{"id":"arena-master","kind":"TÍTULO","icon":"⚔️","name":"Mestre da Arena"},{"id":"storm-emblem","kind":"EMBLEMA","icon":"🌩️","name":"Tempestade Suprema"},{"id":"prism-frame","kind":"MOLDURA","icon":"🔮","name":"Moldura Prisma"}]).find(item => item.id === row.reward_id) })).filter((item: any) => item.name);

  async function sharePlayerCard() {
    const url = window.location.origin + "/jogador/" + profile?.username;
    const title = (profile?.display_name || profile?.username || "Jogador") + " • LOOTIX";
    const description = "Nível " + level + " · " + items.length + " itens · " + rank.name;
    if (navigator.share) {
      try { await navigator.share({ title, text: description, url }); return; } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setShareMessage("Link do cartão copiado!");
    } catch {
      setShareMessage("Copie o endereço desta página para compartilhar seu cartão.");
    }
  }

  useEffect(() => {
    let active = true;
    async function load() {
      const { data } = await supabase.from("user_profiles").select("user_id, username, display_name, bio, is_public, avatar_url, profile_theme, banner_style, showcase_cosmetic_ids").eq("username", username).eq("is_public", true).maybeSingle();
      if (!active) return;
      if (!data) { setNotFound(true); setLoading(false); return; }
      setProfile(data as Profile);
      const { data: cosmetics } = await supabase.from("user_cosmetics").select("id, name, type, rarity, image_url").eq("user_id", data.user_id).order("added_at", { ascending: false });
      if (!active) return;
      setItems((cosmetics || []) as Cosmetic[]);
      const showcaseIds = Array.isArray(data.showcase_cosmetic_ids) ? data.showcase_cosmetic_ids : [];
      if (showcaseIds.length) {
        const { data: featured } = await supabase.from("user_cosmetics").select("id, name, type, rarity, image_url").eq("user_id", data.user_id).in("id", showcaseIds);
        if (!active) return;
        setShowcase((featured || []) as Cosmetic[]);
      }
      const { data: worn } = await supabase.from("user_equipped_rewards").select("reward_kind,reward_id").eq("user_id", data.user_id);
      if (!active) return;
      setEquipped((worn || []) as EquippedReward[]);
      setLoading(false);
    }
    if (username) load();
    return () => { active = false; };
  }, [username]);

  if (loading) return <main className="profile-page"><div className="catalog-state">CARREGANDO JOGADOR...</div></main>;
  if (notFound || !profile) return <main className="profile-page"><header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a></header><section className="profile-settings"><div className="eyebrow">JOGADOR NÃO ENCONTRADO</div><h1>PERFIL<br/><span>INDISPONÍVEL.</span></h1><p>Este perfil não existe ou está privado.</p><a className="account-submit profile-back" href="/">VOLTAR AO LOOTIX →</a></section></main>;

  return <main className="profile-page">
    <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/cosmeticos">CATÁLOGO</a><a href="/conta">CRIAR CONTA</a></div></header>
    <section className={"public-player-hero profile-theme-" + (profile.profile_theme || "classic") + " profile-banner-" + (profile.banner_style || "kevin")}>
      <div className={"player-avatar avatar-frame-" + rank.tone + (equippedFrame?.reward_id === "ice-frame" ? " avatar-equipped-ice" : equippedFrame?.reward_id === "prism-frame" ? " avatar-equipped-prism" : "")}>{profile.avatar_url ? <img src={profile.avatar_url} alt={"Avatar de " + (profile.display_name || profile.username)}/> : <span>🎮</span>}</div><div><div className="eyebrow">JOGADOR DA COMUNIDADE LOOTIX</div><h1>{profile.display_name || profile.username}</h1><p className="player-handle">@{profile.username}</p><div className={"player-title title-" + rank.tone}>{rank.icon} TÍTULO DESBLOQUEADO: {rank.name.toUpperCase()}</div>{profile.bio && <p>{profile.bio}</p>}</div>
      <div className="player-total"><strong>{items.length}</strong><span>ITENS NA COLEÇÃO</span><div className="player-level-mini">NÍVEL {level} · {xp.toLocaleString("pt-BR")} XP</div></div>
    </section>
    <section className="lootix-player-card">
      <div className="player-card-topline"><span>LOOTIX PLAYER CARD</span><span>PLAYER PROFILE / {profile.username.toUpperCase()}</span></div>
      <div className="player-card-main">
        <div className="player-card-avatar">{profile.avatar_url ? <img src={profile.avatar_url} alt="" /> : <span>🎮</span>}</div>
        <div className="player-card-identity"><small>JOGADOR LOOTIX</small><h2>{profile.display_name || profile.username}</h2><span>@{profile.username}</span><b>{rank.icon} {rank.name.toUpperCase()}</b></div>
        <div className="player-card-level"><small>NÍVEL</small><strong>{level}</strong><span>{xp.toLocaleString("pt-BR")} XP</span></div>
      </div>
      <div className="player-card-stats"><div><b>{items.length}</b><span>ITENS</span></div><div><b>{categories}</b><span>CATEGORIAS</span></div><div><b>{unlockedBadges.length}</b><span>MEDALHAS</span></div></div>
      <div className="player-card-footer"><span>CAIA NA ILHA. DOMINE O LOOT.</span><span>LOOTIX.GG • FAN COMMUNITY</span></div>
    </section>
    <div className="player-card-actions"><button type="button" onClick={sharePlayerCard}>COMPARTILHAR CARTÃO ↗</button><button type="button" className="player-card-copy" onClick={async () => { try { await navigator.clipboard.writeText(window.location.href); setShareMessage("Link do cartão copiado!"); } catch { setShareMessage("Não foi possível copiar automaticamente."); } }}>COPIAR LINK</button>{shareMessage && <small role="status">{shareMessage}</small>}</div>
    {showcase.length > 0 && <section className="player-showcase-section"><div className="eyebrow">DESTAQUES DO JOGADOR</div><h2>MINHA <span>VITRINE.</span></h2><div className="player-showcase-grid">{showcase.map(item => <article className="player-showcase-card" key={item.id}><div>{item.image_url ? <img src={item.image_url} alt={item.name} loading="lazy"/> : "🎮"}</div><strong>{item.name}</strong><small>{labels[item.type] || "Cosmético"}</small></article>)}</div></section>}
    {showcase.length > 0 && <a className="player-showcase-open" href={"/vitrine/"+profile.username}>ABRIR VITRINE COMPLETA ↗</a>}
    <section className="player-achievement-strip"><div className={"player-rank-emblem rank-" + rank.tone}><span>{rank.icon}</span><div><small>PATENTE DA COMUNIDADE</small><strong>{rank.name}</strong></div></div><div className="player-stat-chip"><b>{categories}</b><span>CATEGORIAS</span></div><div className="player-stat-chip"><b>{level}</b><span>NÍVEL LOOTIX</span></div><div className="player-stat-chip"><b>{xp.toLocaleString("pt-BR")}</b><span>XP TOTAL</span></div></section>
    <section className="public-badges-section equipped-public-section"><div className="public-badges-heading"><div><div className="eyebrow">IDENTIDADE PERSONALIZADA</div><h2>ITENS <span>EQUIPADOS.</span></h2></div><b>{equippedDetails.length}/3</b></div>{equippedDetails.length ? <div className="equipped-public-grid">{equippedDetails.map((item: any) => <article className={"equipped-public-card equipped-kind-" + item.kind.toLowerCase().replace("í","i")} key={item.reward_id}><span>{item.icon}</span><small>{item.kind}</small><strong>{item.name}</strong></article>)}</div> : <p className="equipped-public-empty">Este jogador ainda não equipou recompensas na vitrine.</p>}</section>
    <section className="public-badges-section"><div className="public-badges-heading"><div><div className="eyebrow">VITRINE DE CONQUISTAS</div><h2>MEDALHAS <span>DESBLOQUEADAS.</span></h2></div><b>{unlockedBadges.length}/{badges.length}</b></div><div className="public-badges-grid">{badges.map(badge => <div key={badge.id} className={"public-badge " + (badge.unlocked ? "earned" : "unearned")} title={badge.name}><span>{badge.unlocked ? badge.icon : "🔒"}</span><small>{badge.name}</small></div>)}</div></section>
    <section className="public-collection-heading"><div><div className="eyebrow">INVENTÁRIO COMPARTILHADO</div><h2>COLEÇÃO DO<br/><span>JOGADOR.</span></h2></div><p>Itens adicionados manualmente pelo jogador. A LOOTIX não sincroniza com a conta Epic Games.</p></section>
    {items.length === 0 ? <div className="catalog-state">Este jogador ainda não adicionou itens à coleção.</div> : <section className="cosmetic-grid">{items.map(item => <article className="cosmetic-card" key={item.id}><div className="cosmetic-art">{item.image_url ? <img src={item.image_url} alt={item.name} loading="lazy"/> : <span>🎮</span>}</div><div className="cosmetic-info"><span className="rarity-label">{labels[item.type] || item.rarity || "Cosmético"}</span><h3 title={item.name}>{item.name}</h3>{item.rarity && <small>{item.rarity}</small>}</div></article>)}</section>}
    <footer className="catalog-footer">Perfil público criado na LOOTIX • Projeto independente de fãs.</footer>
  </main>;
}
