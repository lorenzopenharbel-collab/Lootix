"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Cosmetic = { id: string; cosmetic_id: string; name: string; type: string; rarity: string | null; image_url: string | null };
type Profile = { user_id: string; username: string; display_name: string };

export default function ComparePage() {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [username, setUsername] = useState("");
  const [search, setSearch] = useState("");
  const [myItems, setMyItems] = useState<Cosmetic[]>([]);
  const [theirItems, setTheirItems] = useState<Cosmetic[]>([]);
  const [other, setOther] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [comparing, setComparing] = useState(false);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"all" | "shared" | "mine" | "theirs">("all");

  useEffect(() => {
    let active = true;
    async function loadMine() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.replace("/conta"); return; }
      const { data, error: dbError } = await supabase.from("user_cosmetics").select("id, cosmetic_id, name, type, rarity, image_url").eq("user_id", user.id);
      if (!active) return;
      if (dbError) setError(dbError.message);
      else { setUserId(user.id); setMyItems((data || []) as Cosmetic[]); }
      setLoading(false);
    }
    loadMine();
    return () => { active = false; };
  }, [router]);

  async function compare(event: FormEvent) {
    event.preventDefault();
    setComparing(true);
    setError("");
    setOther(null);
    setTheirItems([]);
    const clean = search.trim().replace(/^@/, "").toLowerCase();
    if (!clean) { setComparing(false); return; }
    const { data: profile, error: profileError } = await supabase.from("user_profiles").select("user_id, username, display_name").eq("username", clean).eq("is_public", true).maybeSingle();
    if (profileError || !profile) {
      setError(profileError?.message || "Jogador não encontrado ou perfil privado. Peça para ele ativar o perfil público.");
      setComparing(false);
      return;
    }
    if (profile.user_id === userId) {
      setError("Essa é sua própria coleção. Digite o nome de outro jogador.");
      setComparing(false);
      return;
    }
    const { data: items, error: itemsError } = await supabase.from("user_cosmetics").select("id, cosmetic_id, name, type, rarity, image_url").eq("user_id", profile.user_id);
    if (itemsError) setError(itemsError.message);
    else {
      setOther(profile as Profile);
      setUsername(clean);
      setTheirItems((items || []) as Cosmetic[]);
      setTab("all");
    }
    setComparing(false);
  }

  const comparison = useMemo(() => {
    if (!other) return { shared: [] as Cosmetic[], mine: myItems, theirs: [] as Cosmetic[] };
    const theirsIds = new Set(theirItems.map(item => item.cosmetic_id));
    const mineIds = new Set(myItems.map(item => item.cosmetic_id));
    return {
      shared: myItems.filter(item => theirsIds.has(item.cosmetic_id)),
      mine: myItems.filter(item => !theirsIds.has(item.cosmetic_id)),
      theirs: theirItems.filter(item => !mineIds.has(item.cosmetic_id))
    };
  }, [myItems, theirItems, other]);

  const visible = tab === "shared" ? comparison.shared : tab === "mine" ? comparison.mine : tab === "theirs" ? comparison.theirs : [...comparison.shared, ...comparison.mine.map(item => ({...item, _side:"mine"})), ...comparison.theirs.map(item => ({...item, _side:"theirs"}))];

  if (loading) return <main className="profile-page"><div className="catalog-state">CARREGANDO SUA COLEÇÃO...</div></main>;

  return <main className="profile-page">
    <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/minha-colecao">MINHA COLEÇÃO</a><a href="/perfil">MEU PERFIL</a><a href="/cosmeticos">CATÁLOGO</a></div></header>
    <section className="profile-settings compare-settings">
      <div className="eyebrow">DESAFIO DE COLECIONADORES</div><h1>COMPARE<br/><span>COLEÇÕES.</span></h1>
      <p>Descubra quais cosméticos vocês têm em comum e quais ainda faltam para cada jogador.</p>
      <form onSubmit={compare} className="compare-form"><label>NOME DO JOGADOR<input value={search} onChange={e => setSearch(e.target.value)} placeholder="@nome_do_jogador" required/></label><button className="account-submit" type="submit" disabled={comparing}>{comparing ? "COMPARANDO..." : "COMPARAR COLEÇÕES →"}</button></form>
      {error && <div className="account-message" role="status">{error}</div>}
    </section>
    {other && <section className="compare-results">
      <div className="compare-player-row"><div><div className="eyebrow">VOCÊ × JOGADOR</div><h2>SUA COLEÇÃO <span>VS.</span> {other.display_name || other.username}</h2><small>@{other.username}</small></div><a href={"/jogador/" + other.username}>VER PERFIL ↗</a></div>
      <div className="compare-stats"><div><strong>{comparison.shared.length}</strong><span>EM COMUM</span></div><div><strong>{comparison.mine.length}</strong><span>SÓ VOCÊ TEM</span></div><div><strong>{comparison.theirs.length}</strong><span>SÓ ELE TEM</span></div></div>
      <div className="compare-tabs"><button className={tab==="all"?"active":""} onClick={()=>setTab("all")}>TODOS ({myItems.length + comparison.theirs.length})</button><button className={tab==="shared"?"active":""} onClick={()=>setTab("shared")}>EM COMUM ({comparison.shared.length})</button><button className={tab==="mine"?"active":""} onClick={()=>setTab("mine")}>SÓ MEUS ({comparison.mine.length})</button><button className={tab==="theirs"?"active":""} onClick={()=>setTab("theirs")}>SÓ DELE ({comparison.theirs.length})</button></div>
      {visible.length === 0 ? <div className="catalog-state">Nenhum item nesta categoria.</div> : <div className="cosmetic-grid">{visible.map((item, index) => {
        const side = " _side" in item ? item._side : "shared";
        return <article className="cosmetic-card" key={item.cosmetic_id + side}><div className="cosmetic-art">{item.image_url ? <img src={item.image_url} alt={item.name} loading="lazy"/> : <span>🎮</span>}</div><div className="cosmetic-info"><span className="rarity-label">{side === "shared" ? "EM COMUM" : side === "mine" ? "SÓ VOCÊ TEM" : "SÓ " + (other.display_name || other.username).toUpperCase() + " TEM"}</span><h3>{item.name}</h3>{item.rarity && <small>{item.rarity}</small>}</div></article>;
      })}</div>}
    </section>}
  </main>;
}
