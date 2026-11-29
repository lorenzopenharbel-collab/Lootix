"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type OwnedItem = { id: string; type: string };
const catalog = [
  { id: "starter", icon: "🪙", name: "Emblema de Chegada", kind: "EMBLEMA", requirement: "Adicione 1 cosmético à coleção.", test: (items: OwnedItem[]) => items.length >= 1 },
  { id: "explorer", icon: "🎒", name: "Explorador", kind: "TÍTULO", requirement: "Adicione 10 cosméticos.", test: (items: OwnedItem[]) => items.length >= 10 },
  { id: "ice-frame", icon: "🧊", name: "Moldura Congelada", kind: "MOLDURA", requirement: "Adicione 25 cosméticos.", test: (items: OwnedItem[]) => items.length >= 25 },
  { id: "crystal", icon: "💎", name: "Cristal Raro", kind: "EMBLEMA", requirement: "Adicione 50 cosméticos.", test: (items: OwnedItem[]) => items.length >= 50 },
  { id: "veteran", icon: "👑", name: "Veterano da Ilha", kind: "TÍTULO", requirement: "Adicione 100 cosméticos.", test: (items: OwnedItem[]) => items.length >= 100 },
  { id: "versatile", icon: "🌈", name: "Coleção Versátil", kind: "EMBLEMA", requirement: "Tenha itens de 3 categorias.", test: (items: OwnedItem[]) => new Set(items.map(item => item.type)).size >= 3 },
  { id: "legend", icon: "🏆", name: "Lenda da Temporada", kind: "TÍTULO", requirement: "Alcance 50 itens na coleção.", test: (items: OwnedItem[]) => items.length >= 50 },
  { id: "flame", icon: "🔥", name: "Chama Lendária", kind: "EMBLEMA", requirement: "Alcance 75 itens na coleção.", test: (items: OwnedItem[]) => items.length >= 75 },
  { id: "arena-master", icon: "⚔️", name: "Mestre da Arena", kind: "TÍTULO", requirement: "Alcance 150 itens na coleção.", test: (items: OwnedItem[]) => items.length >= 150 },
  { id: "storm-emblem", icon: "🌩️", name: "Tempestade Suprema", kind: "EMBLEMA", requirement: "Alcance 200 itens na coleção.", test: (items: OwnedItem[]) => items.length >= 200 },
  { id: "prism-frame", icon: "🔮", name: "Moldura Prisma", kind: "MOLDURA", requirement: "Alcance 150 itens na coleção.", test: (items: OwnedItem[]) => items.length >= 150 }
];

export default function RewardsInventoryPage() {
  const router = useRouter();
  const [items, setItems] = useState<OwnedItem[]>([]);
  const [userId, setUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [equipped, setEquipped] = useState<Record<string, string>>({});
  const [actionMessage, setActionMessage] = useState("");
  const [savingReward, setSavingReward] = useState("");
  const rarityOf = (id: string) => id === "starter" || id === "explorer" ? "COMUM" : ["ice-frame","crystal","versatile"].includes(id) ? "RARO" : ["veteran","legend","flame"].includes(id) ? "ÉPICO" : "LENDÁRIO";
  useEffect(() => {
    let active = true;
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.replace("/conta"); return; }
      setUserId(user.id);
      const { data, error: dbError } = await supabase.from("user_cosmetics").select("id,type");
      if (!active) return;
      if (dbError) setError("Não foi possível carregar seu inventário de recompensas.");
      else setItems((data || []) as OwnedItem[]);
      const { data: worn } = await supabase.from("user_equipped_rewards").select("reward_kind,reward_id");
      if (active && worn) setEquipped(Object.fromEntries(worn.map((row: any) => [row.reward_kind, row.reward_id])));
      setLoading(false);
    }
    load();
    return () => { active = false; };
  }, [router]);
  const rewards = useMemo(() => catalog.map(item => ({ ...item, unlocked: item.test(items) })), [items]);
  const unlocked = rewards.filter(item => item.unlocked);
  function rewardProgress(item: typeof catalog[number]) {
    const categoryCount = new Set(items.map(entry => entry.type)).size;
    const goal = item.id === "starter" ? 1 : item.id === "explorer" ? 10 : item.id === "ice-frame" ? 25 : item.id === "crystal" || item.id === "legend" ? 50 : item.id === "flame" ? 75 : item.id === "veteran" ? 100 : item.id === "arena-master" ? 150 : item.id === "storm-emblem" ? 200 : 3;
    const current = item.id === "versatile" ? categoryCount : items.length;
    return { current: Math.min(current, goal), goal, percent: Math.min(100, Math.round(current / goal * 100)) };
  }
  async function toggleEquip(item: typeof catalog[number]) {
    setSavingReward(item.id); setActionMessage("");
    const kind = item.kind;
    const result = equipped[kind] === item.id
      ? await supabase.from("user_equipped_rewards").delete().eq("reward_kind", kind)
      : await supabase.from("user_equipped_rewards").upsert({ user_id: userId, reward_kind: kind, reward_id: item.id }, { onConflict: "user_id,reward_kind" });
    if (result.error) setActionMessage(result.error.message.includes("bloqueada") ? "Essa recompensa ainda não foi liberada." : "Não foi possível atualizar o equipamento. Confira se a migração foi aplicada.");
    else setEquipped(current => { const next = { ...current }; if (next[kind] === item.id) delete next[kind]; else next[kind] = item.id; return next; });
    setSavingReward("");
  }
  return <main className="profile-page reward-inventory-page">
    <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/perfil">MEU PERFIL</a><a href="/conquistas">CONQUISTAS</a><a href="/temporadas">TEMPORADAS</a></div></header>
    <section className="reward-inventory-hero"><div className="eyebrow">CENTRAL DE RECOMPENSAS LOOTIX</div><h1>SEU LOOT.<br/><span>SUA IDENTIDADE.</span></h1><p>Seu inventário reúne os emblemas, títulos e molduras liberados pelo progresso da sua coleção.</p><div className="reward-inventory-count"><strong>{unlocked.length}<small> / {rewards.length}</small></strong><span>RECOMPENSAS DESBLOQUEADAS</span></div></section>
    {loading ? <div className="catalog-state">CARREGANDO INVENTÁRIO...</div> : error ? <div className="catalog-state" role="alert">{error}</div> : <>
      <section className="reward-inventory-section"><div className="reward-inventory-heading"><div><div className="eyebrow">SUA VITRINE</div><h2>DESBLOQUEADAS <span>({unlocked.length})</span></h2></div><a href="/perfil">EDITAR PERFIL ↗</a></div><div className="reward-inventory-grid">{rewards.filter(item => item.unlocked).map(item => <article className={"reward-inventory-card unlocked reward-rarity-" + rarityOf(item.id).toLowerCase()} key={item.id}><div className="reward-inventory-icon">{item.icon}</div><small>{item.kind}</small><h3>{item.name}</h3><span className="reward-rarity-label">{rarityOf(item.id)}</span><span>LIBERADA</span><button type="button" className={"reward-equip-button " + (equipped[item.kind] === item.id ? "equipped" : "")} disabled={savingReward === item.id} onClick={() => toggleEquip(item)}>{savingReward === item.id ? "SALVANDO..." : equipped[item.kind] === item.id ? "EQUIPADA ✓" : "EQUIPAR"}</button></article>)}</div>{unlocked.length === 0 && <p className="reward-inventory-empty">Sua primeira recompensa aparecerá aqui quando você adicionar um cosmético à coleção.</p>}</section>
      {actionMessage && <p className="reward-action-message" role="status">{actionMessage}</p>}
      <section className="reward-inventory-section locked-reward-section"><div className="eyebrow">PRÓXIMOS OBJETIVOS</div><h2>AINDA <span>BLOQUEADAS.</span></h2><div className="reward-inventory-grid">{rewards.filter(item => !item.unlocked).map(item => <article className={"reward-inventory-card locked reward-rarity-" + rarityOf(item.id).toLowerCase()} key={item.id}><div className="reward-inventory-icon">🔒</div><small>{item.kind}</small><h3>{item.name}</h3><p>{item.requirement}</p><div className="reward-progress"><i style={{ width: rewardProgress(item).percent + "%" }}/></div><small className="reward-progress-label">{rewardProgress(item).current} / {rewardProgress(item).goal} {item.id === "versatile" ? "CATEGORIAS" : "ITENS"}</small></article>)}</div></section>
    </>}
    <div className="season-links"><a href="/cosmeticos">EXPLORAR COSMÉTICOS ↗</a><a href="/minha-colecao">MINHA COLEÇÃO ↗</a><a href="/temporadas">PASSE DA TEMPORADA ↗</a></div>
    <footer className="catalog-footer">LOOTIX • Recompensas comunitárias calculadas com base na coleção da plataforma. Não são itens oficiais do Fortnite.</footer>
  </main>;
}
