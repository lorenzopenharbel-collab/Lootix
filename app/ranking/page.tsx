"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Player = { user_id: string; username: string; display_name: string; bio: string; cosmetic_count: number };

export default function RankingPage() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      const { data, error: queryError } = await supabase
        .from("public_player_leaderboard")
        .select("user_id, username, display_name, bio, cosmetic_count")
        .order("cosmetic_count", { ascending: false })
        .order("username", { ascending: true })
        .limit(100);
      if (!active) return;
      if (queryError) setError("Não foi possível carregar o ranking. Tente novamente mais tarde.");
      else setPlayers((data || []) as Player[]);
      setLoading(false);
    }
    load();
    return () => { active = false; };
  }, []);

  return <main className="profile-page ranking-page">
    <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/minha-colecao">MINHA COLEÇÃO</a><a href="/comparar">COMPARAR</a><a href="/perfil">MEU PERFIL</a></div></header>
    <section className="ranking-hero">
      <div className="eyebrow">HALL DOS COLECIONADORES</div>
      <h1>RANKING<br/><span>LOOTIX.</span></h1>
      <p>Quem tem a maior coleção da comunidade? Veja os jogadores que mais cadastraram cosméticos no LOOTIX.</p>
      <div className="ranking-total"><strong>{players.length}</strong><span>JOGADORES PÚBLICOS NO RANKING</span></div>
    </section>
    {loading ? <div className="catalog-state">CARREGANDO RANKING...</div> : error ? <div className="catalog-state">{error}</div> : players.length === 0 ? <div className="ranking-empty"><div>🏆</div><h2>O PRIMEIRO LUGAR<br/>ESTÁ ESPERANDO.</h2><p>Ainda não há coleções públicas no ranking. Crie seu perfil, adicione itens e ative a opção de perfil público para participar.</p><a className="account-submit" href="/perfil">CRIAR MEU PERFIL →</a></div> : <section className="ranking-list">
      <div className="ranking-list-heading"><span>POSIÇÃO / JOGADOR</span><span>COSMÉTICOS</span></div>
      {players.map((player, index) => <article className={"ranking-row " + (index < 3 ? "top-player top-player-" + (index + 1) : "")} key={player.user_id}>
        <div className="ranking-position">{index === 0 ? "🥇" : index === 1 ? "🥈" : index === 2 ? "🥉" : String(index + 1).padStart(2, "0")}</div>
        <div className="ranking-avatar">🎮</div>
        <div className="ranking-player"><strong>{player.display_name || player.username}</strong><span>@{player.username}</span></div>
        <div className="ranking-score"><strong>{Number(player.cosmetic_count).toLocaleString("pt-BR")}</strong><span>ITENS</span></div>
        <a className="ranking-open" href={"/jogador/" + player.username}>VER PERFIL ↗</a>
      </article>)}
      <p className="ranking-note">Ranking baseado na quantidade de itens cadastrados manualmente em coleções públicas. Não é sincronizado nem verificado pela Epic Games. Empates são ordenados pelo nome de usuário.</p>
    </section>}
    <footer className="catalog-footer">LOOTIX • Comunidade independente de fãs de Fortnite.</footer>
  </main>;
}
