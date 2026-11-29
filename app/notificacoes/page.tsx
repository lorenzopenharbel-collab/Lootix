"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Notification = {
  id: string;
  title: string;
  message: string;
  kind: "achievement" | "challenge" | "info";
  href: string;
  read_at: string | null;
  created_at: string;
};

export default function NotificationsPage() {
  const router = useRouter();
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.replace("/conta"); return; }
    const { data, error: dbError } = await supabase
      .from("user_notifications")
      .select("id,title,message,kind,href,read_at,created_at")
      .order("created_at", { ascending: false })
      .limit(100);
    if (dbError) setError("Não foi possível carregar suas notificações. Tente novamente.");
    else setItems((data || []) as Notification[]);
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    async function initialLoad() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.replace("/conta"); return; }
      const { data, error: dbError } = await supabase
        .from("user_notifications")
        .select("id,title,message,kind,href,read_at,created_at")
        .order("created_at", { ascending: false })
        .limit(100);
      if (!active) return;
      if (dbError) setError("Não foi possível carregar suas notificações. Tente novamente.");
      else setItems((data || []) as Notification[]);
      setLoading(false);
    }
    initialLoad();
    return () => { active = false; };
  }, [router]);

  const unread = items.filter(item => !item.read_at).length;

  async function markRead(item: Notification) {
    if (item.read_at) { router.push(item.href || "/notificacoes"); return; }
    setBusy(true);
    const readAt = new Date().toISOString();
    const { error: updateError } = await supabase.from("user_notifications").update({ read_at: readAt }).eq("id", item.id);
    if (updateError) setError("Não foi possível atualizar esta notificação.");
    else {
      setItems(current => current.map(entry => entry.id === item.id ? { ...entry, read_at: readAt } : entry));
      router.push(item.href || "/notificacoes");
    }
    setBusy(false);
  }

  async function markAllRead() {
    setBusy(true);
    const readAt = new Date().toISOString();
    const { error: updateError } = await supabase.from("user_notifications").update({ read_at: readAt }).is("read_at", null);
    if (updateError) setError("Não foi possível marcar todas como lidas.");
    else setItems(current => current.map(item => ({ ...item, read_at: item.read_at || readAt })));
    setBusy(false);
  }

  const dateLabel = (value: string) => new Date(value).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

  return <main className="profile-page notifications-page">
    <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/minha-colecao">MINHA COLEÇÃO</a><a href="/desafios">DESAFIOS</a><a href="/conquistas">CONQUISTAS</a></div></header>
    <section className="notifications-hero">
      <div className="eyebrow">CENTRAL DE AVISOS</div>
      <h1>SUAS <span>NOTIFICAÇÕES.</span></h1>
      <p>Acompanhe conquistas desbloqueadas e desafios concluídos na sua conta LOOTIX.</p>
      <div className="notification-summary"><strong>{unread}</strong><span>NÃO LIDAS</span></div>
      {unread > 0 && <button className="account-submit notification-mark-all" onClick={markAllRead} disabled={busy}>MARCAR TODAS COMO LIDAS</button>}
    </section>
    {loading ? <div className="catalog-state">CARREGANDO NOTIFICAÇÕES...</div> : error ? <div className="catalog-state">{error}</div> : items.length === 0 ? <div className="notifications-empty"><div>🔔</div><h2>TUDO TRANQUILO POR AQUI.</h2><p>Quando você desbloquear uma conquista ou concluir um desafio, o aviso aparecerá aqui.</p><a href="/desafios">VER DESAFIOS →</a></div> : <section className="notification-list">
      {items.map(item => <article className={"notification-card " + (!item.read_at ? "notification-unread" : "")} key={item.id}>
        <div className="notification-icon">{item.kind === "achievement" ? "🏅" : item.kind === "challenge" ? "🏆" : "🔔"}</div>
        <div className="notification-copy"><div className="notification-meta"><span>{item.kind === "achievement" ? "CONQUISTA" : item.kind === "challenge" ? "DESAFIO" : "AVISO"}</span>{!item.read_at && <b>NOVA</b>}</div><h2>{item.title}</h2><p>{item.message}</p><small>{dateLabel(item.created_at)}</small></div>
        <button onClick={() => markRead(item)} disabled={busy}>{item.read_at ? "ABRIR →" : "VER AVISO →"}</button>
      </article>)}
    </section>}
    <div className="achievement-actions"><a href="/minha-colecao">MINHA COLEÇÃO →</a><a href="/desafios">VER DESAFIOS ↗</a></div>
    <footer className="catalog-footer">LOOTIX • Seus avisos são privados e vinculados à sua conta.</footer>
  </main>;
}
