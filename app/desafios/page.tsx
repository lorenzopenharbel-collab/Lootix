"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type OwnedItem = { id: string; type: string; name: string; added_at: string };

function mondayStart(date: Date) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay();
  d.setUTCDate(d.getUTCDate() - ((day + 6) % 7));
  return d;
}
const startOfMonth = (date: Date) => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));

export default function ChallengesPage() {
  const router = useRouter();
  const [items, setItems] = useState<OwnedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [now] = useState(() => new Date());

  useEffect(() => {
    let active = true;
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.replace("/conta"); return; }
      const { data, error: dbError } = await supabase.from("user_cosmetics").select("id, type, name, added_at").order("added_at", { ascending: false });
      if (!active) return;
      if (dbError) setError("Não foi possível carregar seus desafios. Tente novamente.");
      else setItems((data || []) as OwnedItem[]);
      setLoading(false);
    }
    load();
    return () => { active = false; };
  }, [router]);

  const data = useMemo(() => {
    const weekStart = mondayStart(now);
    const monthStart = startOfMonth(now);
    const weekly = items.filter(item => new Date(item.added_at) >= weekStart);
    const monthly = items.filter(item => new Date(item.added_at) >= monthStart);
    const weekEnd = new Date(weekStart); weekEnd.setUTCDate(weekEnd.getUTCDate() + 6);
    const challenges = [
      { icon: "🎒", title: "Reabasteça o inventário", desc: "Adicione 3 cosméticos à sua coleção nesta semana.", current: weekly.length, goal: 3 },
      { icon: "🧥", title: "Visual renovado", desc: "Adicione 2 skins nesta semana.", current: weekly.filter(item => item.type === "outfit").length, goal: 2 },
      { icon: "🧩", title: "Coleção versátil", desc: "Adicione itens de 2 categorias diferentes nesta semana.", current: new Set(weekly.map(item => item.type)).size, goal: 2 }
    ];
    return { weekStart, weekEnd, weekly, monthly, challenges };
  }, [items, now]);

  const seasonDone = data.monthly.length >= 20;
  const seasonProgress = Math.min(100, Math.round(data.monthly.length / 20 * 100));
  const dateLabel = (date: Date) => date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", timeZone: "UTC" });

  useEffect(() => {
    if (loading || error) return;
    let active = true;
    async function notifyCompleted() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || !active) return;
      const weekKey = data.weekStart.toISOString().slice(0, 10);
      const monthKey = now.toISOString().slice(0, 7);
      const rows = [
        ...data.challenges.filter(ch => ch.current >= ch.goal).map(ch => ({
          user_id: user.id,
          title: "Desafio semanal concluído!",
          message: `${ch.title}: você completou esta missão.`,
          kind: "challenge",
          href: "/desafios",
          reference_key: `weekly:${weekKey}:${ch.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`
        })),
        ...(seasonDone ? [{
          user_id: user.id,
          title: "Desafio mensal concluído!",
          message: "Você cadastrou 20 cosméticos neste mês. Mandou bem!",
          kind: "challenge",
          href: "/desafios",
          reference_key: `monthly:${monthKey}`
        }] : [])
      ];
      if (rows.length) {
        await supabase.from("user_notifications").upsert(rows, { onConflict: "user_id,reference_key", ignoreDuplicates: true });
      }
    }
    notifyCompleted();
    return () => { active = false; };
  }, [data, seasonDone, loading, error, now]);

  return <main className="profile-page challenges-page">
    <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/minha-colecao">MINHA COLEÇÃO</a><a href="/notificacoes">NOTIFICAÇÕES</a><a href="/conquistas">CONQUISTAS</a><a href="/ranking">RANKING</a></div></header>
    <section className="challenges-hero">
      <div className="eyebrow">MISSÕES DA COMUNIDADE</div>
      <h1>DESAFIOS<br/><span>LOOTIX.</span></h1>
      <p>Complete missões semanais e o desafio da temporada para manter sua coleção crescendo.</p>
      <div className="challenge-period"><span>SEMANA ATUAL</span><strong>{dateLabel(data.weekStart)} — {dateLabel(data.weekEnd)}</strong></div>
    </section>
    {loading ? <div className="catalog-state">CARREGANDO SEUS DESAFIOS...</div> : error ? <div className="catalog-state">{error}</div> : <>
      <section className="challenge-section">
        <div className="challenge-section-title"><div><div className="eyebrow">RENOVA TODA SEGUNDA-FEIRA</div><h2>MISSÕES <span>SEMANAIS.</span></h2></div><span className="challenge-count">{data.challenges.filter(ch => ch.current >= ch.goal).length}/{data.challenges.length} CONCLUÍDAS</span></div>
        <div className="weekly-challenge-grid">{data.challenges.map(ch => {
          const percent = Math.min(100, Math.round(ch.current / ch.goal * 100));
          const done = ch.current >= ch.goal;
          return <article className={"weekly-challenge " + (done ? "challenge-done" : "")} key={ch.title}>
            <div className="weekly-challenge-top"><span>{ch.icon}</span><b>{done ? "✓ CONCLUÍDA" : "EM ANDAMENTO"}</b></div>
            <h3>{ch.title}</h3><p>{ch.desc}</p>
            <div className="achievement-progress-label"><span>{Math.min(ch.current, ch.goal)} / {ch.goal}</span><strong>{percent}%</strong></div>
            <div className="achievement-progress"><i style={{ width: percent + "%" }}/></div>
          </article>;
        })}</div>
      </section>
      <section className="season-challenge">
        <div className="season-art">🏆</div><div className="season-content"><div className="eyebrow">DESAFIO DA TEMPORADA · {now.toLocaleDateString("pt-BR", { month: "long", year: "numeric" }).toUpperCase()}</div><h2>{seasonDone ? "MISSÃO CONCLUÍDA!" : "O GRANDE COLECIONADOR."}</h2><p>Cadastre 20 cosméticos durante este mês para completar o desafio da temporada.</p><div className="achievement-progress-label"><span>{Math.min(data.monthly.length, 20)} / 20 cosméticos adicionados neste mês</span><strong>{seasonProgress}%</strong></div><div className="achievement-progress"><i style={{ width: seasonProgress + "%" }}/></div><span className="season-status">{seasonDone ? "✦ DESAFIO CONCLUÍDO" : "CONTINUE ADICIONANDO ITENS PARA AVANÇAR"}</span></div>
      </section>
      <p className="challenge-disclaimer">O progresso é calculado pelas datas em que os itens foram adicionados à sua coleção LOOTIX. Remover um item também reduz o progresso correspondente. As missões são desafios comunitários não oficiais e não concedem recompensas dentro do Fortnite.</p>
    </>}
    <div className="achievement-actions"><a href="/cosmeticos">ADICIONAR COSMÉTICOS →</a><a href="/conquistas">VER CONQUISTAS ↗</a></div>
    <footer className="catalog-footer">LOOTIX • Desafios independentes criados para a comunidade.</footer>
  </main>;
}
