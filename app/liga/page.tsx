"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

type Player = { user_id: string; username: string; display_name: string; cosmetic_count: number };
const divisions = [
  { name: "Bronze", icon: "🥉", min: 0, color: "#bd815d", note: "O começo da jornada" },
  { name: "Prata", icon: "🥈", min: 500, color: "#b9c7d8", note: "Colecionador em evolução" },
  { name: "Ouro", icon: "🥇", min: 1500, color: "#f1c65b", note: "Destaque da comunidade" },
  { name: "Platina", icon: "💠", min: 3000, color: "#63d5dc", note: "Consistência e variedade" },
  { name: "Diamante", icon: "💎", min: 6000, color: "#7cbcff", note: "Elite dos colecionadores" },
  { name: "Elite", icon: "⚡", min: 10000, color: "#c49aff", note: "Uma força na ilha" },
  { name: "Lenda", icon: "👑", min: 15000, color: "#ffbd62", note: "O topo da Liga LOOTIX" }
];
function getDivision(xp: number) {
  return [...divisions].reverse().find(d => xp >= d.min) || divisions[0];
}
export default function LeaguePage() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [myItems, setMyItems] = useState(0);
  const [myUsername, setMyUsername] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    async function load() {
      const [{ data: { user } }, { data, error: rankingError }] = await Promise.all([
        supabase.auth.getUser(),
        supabase.from("public_player_leaderboard").select("user_id,username,display_name,cosmetic_count").order("cosmetic_count", { ascending: false }).order("username", { ascending: true }).limit(100)
      ]);
      if (!active) return;
      if (rankingError) setError("Não foi possível carregar a Liga agora.");
      else setPlayers((data || []) as Player[]);
      if (user) {
        const [{ count }, { data: profile }] = await Promise.all([
          supabase.from("user_cosmetics").select("id", { count: "exact", head: true }),
          supabase.from("user_profiles").select("username").eq("user_id", user.id).maybeSingle()
        ]);
        if (!active) return;
        setMyItems(count || 0);
        setMyUsername(profile?.username || "");
      }
      setLoading(false);
    }
    load();
    return () => { active = false; };
  }, []);
  const xp = myItems * 100;
  const division = getDivision(xp);
  const next = divisions.find(d => d.min > xp);
  const progress = next ? Math.min(100, Math.round((xp - division.min) / (next.min - division.min) * 100)) : 100;
  const sorted = useMemo(() => [...players].sort((a,b) => Number(b.cosmetic_count)-Number(a.cosmetic_count) || a.username.localeCompare(b.username)), [players]);
  const myPosition = sorted.findIndex(p => p.username === myUsername) + 1;
  const divisionCounts = divisions.map(d => ({...d,count:sorted.filter(p=>getDivision(Number(p.cosmetic_count)*100).name===d.name).length}));
  return <main className="profile-page league-page">
    <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/temporadas">TEMPORADAS</a><a href="/ranking">RANKING</a><a href="/progresso">PROGRESSO</a></div></header>
    <section className="league-hero"><div className="eyebrow">COMPETIÇÃO DA COMUNIDADE • TEMPORADA 01</div><h1>SUA LIGA.<br/><span>SUA ASCENSÃO.</span></h1><p>Transforme sua coleção em reputação. Ganhe XP comunitário, suba de divisão e acompanhe os maiores colecionadores da LOOTIX.</p><div className="league-season-pill"><span className="pulse"/> TEMPORADA 01 · ASCENSÃO DA ILHA <b>7 DIVISÕES</b></div></section>
    {loading ? <div className="catalog-state">CARREGANDO LIGA...</div> : error ? <div className="catalog-state" role="alert">{error}</div> : <>
      <section className="league-current">
        <div className="league-rank-art" style={{borderColor:division.color,boxShadow:"0 0 40px "+division.color+"22"}}><span>{division.icon}</span><small>SUA DIVISÃO</small><b style={{color:division.color}}>{division.name.toUpperCase()}</b></div>
        <div className="league-current-info"><div className="eyebrow">SEU DESEMPENHO</div><h2>{myUsername ? "@"+myUsername : "ENTRE NA DISPUTA"}</h2><p>{division.note}. {next ? "Continue adicionando itens para chegar à divisão "+next.name+"." : "Você alcançou a divisão máxima da Liga LOOTIX."}</p><div className="league-xp-line"><strong>{xp.toLocaleString("pt-BR")} XP</strong><span>{myItems} itens cadastrados</span></div><div className="league-meter"><i style={{width:progress+"%",background:division.color}}/></div><small className="league-next">{next ? (next.min-xp).toLocaleString("pt-BR")+" XP para "+next.name : "DIVISÃO MÁXIMA ALCANÇADA"}</small><div className="league-position">{myPosition ? <><b>#{myPosition}</b><span>SUA POSIÇÃO NO RANKING PÚBLICO</span></> : <><b>—</b><span>{myUsername ? "ATIVE SEU PERFIL PÚBLICO PARA APARECER" : "ENTRE NA CONTA PARA VER SUA DIVISÃO"}</span></>}</div></div>
      </section>
      <section className="league-divisions"><div className="eyebrow">CAMINHO ATÉ O TOPO</div><h2>AS <span>DIVISÕES.</span></h2><div className="league-division-grid">{divisionCounts.map(d=><article className={"league-division-card "+(d.name===division.name?"active":"")} key={d.name} style={{"--division-color":d.color} as React.CSSProperties}><span>{d.icon}</span><h3>{d.name}</h3><b>{d.min.toLocaleString("pt-BR")} XP</b><small>{d.count} JOGADORES</small>{d.name===division.name&&<em>SUA DIVISÃO</em>}</article>)}</div></section>
      <section className="league-leaderboard"><div className="eyebrow">HALL COMPETITIVO</div><h2>TOP <span>JOGADORES.</span></h2>{sorted.length===0?<p className="league-empty">Ainda não há jogadores com perfil público. Seja o primeiro a entrar na Liga!</p>:<><div className="league-table-head"><span>POSIÇÃO / JOGADOR</span><span>DIVISÃO</span><span>XP</span></div>{sorted.slice(0,50).map((p,i)=>{const d=getDivision(Number(p.cosmetic_count)*100);return <article className={"league-player-row "+(p.username===myUsername?"is-me":"")} key={p.user_id}><b className="league-place">{i<3?["🥇","🥈","🥉"][i]:"#"+(i+1)}</b><div className="league-player-name"><strong>{p.display_name||p.username}</strong><small>@{p.username}</small></div><span className="league-player-division" style={{color:d.color}}>{d.icon} {d.name}</span><strong className="league-player-xp">{(Number(p.cosmetic_count)*100).toLocaleString("pt-BR")}</strong><a href={"/jogador/"+p.username} aria-label={"Ver perfil de "+p.username}>↗</a></article>})}<p className="league-disclaimer">XP calculado com base nos cosméticos cadastrados em perfis públicos. A Liga é uma classificação comunitária independente, não representa o ranking competitivo oficial do Fortnite.</p></>}</section>
    </>}
    <div className="season-links"><a href="/temporadas">PASSE DA TEMPORADA ↗</a><a href="/ranking">RANKING COMPLETO ↗</a><a href="/minha-colecao">MINHA COLEÇÃO ↗</a></div>
    <footer className="catalog-footer">LOOTIX • Liga comunitária independente. Pontos e divisões são exclusivos da plataforma.</footer>
  </main>;
}
