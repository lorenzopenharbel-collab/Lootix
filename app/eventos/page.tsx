"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type UserEvent = {
  id: string;
  title: string;
  event_type: "tournament" | "community" | "watchparty" | "other";
  region: string;
  starts_at: string;
  notes: string;
  link: string | null;
};

const typeLabels: Record<string, string> = {
  tournament: "TORNEIO",
  community: "EVENTO DA COMUNIDADE",
  watchparty: "WATCH PARTY",
  other: "OUTRO"
};

const regions = ["BR", "NAE", "NAW", "EU", "ASIA", "OCE", "ME", "GLOBAL"];

export default function EventsPage() {
  const router = useRouter();
  const [events, setEvents] = useState<UserEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState("");
  const [eventType, setEventType] = useState("tournament");
  const [region, setRegion] = useState("BR");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("19:00");
  const [notes, setNotes] = useState("");
  const [link, setLink] = useState("");
  const [scheduleRegion, setScheduleRegion] = useState("BR");
  const [showPast, setShowPast] = useState(false);

  async function loadEvents() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.replace("/conta"); return; }
    const { data, error: dbError } = await supabase.from("user_events")
      .select("id,title,event_type,region,starts_at,notes,link")
      .order("starts_at", { ascending: true });
    if (dbError) setError("Não foi possível carregar seu calendário.");
    else setEvents((data || []) as UserEvent[]);
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    async function initialLoad() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.replace("/conta"); return; }
      const { data, error: dbError } = await supabase.from("user_events")
        .select("id,title,event_type,region,starts_at,notes,link")
        .order("starts_at", { ascending: true });
      if (!active) return;
      if (dbError) setError("Não foi possível carregar seu calendário.");
      else setEvents((data || []) as UserEvent[]);
      setLoading(false);
    }
    initialLoad();
    return () => { active = false; };
  }, [router]);

  const now = new Date();
  const upcoming = useMemo(() => events.filter(event => new Date(event.starts_at) >= now), [events]);
  const past = useMemo(() => events.filter(event => new Date(event.starts_at) < now).reverse(), [events]);
  const visible = showPast ? past : upcoming;

  async function addEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!date || !time) { setError("Informe a data e o horário do evento."); return; }
    if (link && !/^https:\/\//i.test(link)) { setError("O link precisa começar com https://."); return; }
    const startsAt = new Date(date + "T" + time);
    if (Number.isNaN(startsAt.getTime())) { setError("Data ou horário inválido."); return; }
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.replace("/conta"); setSaving(false); return; }
    const { data, error: insertError } = await supabase.from("user_events").insert({
      user_id: user.id, title: title.trim(), event_type: eventType, region,
      starts_at: startsAt.toISOString(), notes: notes.trim(), link: link.trim() || null
    }).select("id,title,event_type,region,starts_at,notes,link").single();
    if (insertError) setError("Não foi possível salvar. Confira o título e tente novamente.");
    else {
      setEvents(current => [...current, data as UserEvent].sort((a,b) => a.starts_at.localeCompare(b.starts_at)));
      setTitle(""); setNotes(""); setLink(""); setDate(""); setTime("19:00");
    }
    setSaving(false);
  }

  async function deleteEvent(id: string) {
    const { error: deleteError } = await supabase.from("user_events").delete().eq("id", id);
    if (deleteError) setError("Não foi possível remover este evento.");
    else setEvents(current => current.filter(event => event.id !== id));
  }

  const formatDate = (value: string) => new Date(value).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "long", year: "numeric" });
  const formatTime = (value: string) => new Date(value).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

  return <main className="catalog-page events-page">
    <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/agenda">AGENDA OFICIAL</a><a href="/minha-colecao">MINHA COLEÇÃO</a><a href="/notificacoes">NOTIFICAÇÕES</a></div></header>
    <section className="events-hero">
      <div className="eyebrow">CALENDÁRIO E COMUNIDADE LOOTIX</div>
      <h1>MARQUE SEU <span>DROP.</span></h1>
      <p>Acompanhe a programação competitiva oficial e organize os torneios e eventos que você não quer perder.</p>
      <div className="events-hero-stats"><div><b>{upcoming.length}</b><span>EVENTOS FUTUROS SALVOS</span></div><div><b>{past.length}</b><span>EVENTOS PASSADOS</span></div><a href="#meu-calendario">MEU CALENDÁRIO ↓</a></div>
    </section>

    <section className="events-section">
      <div className="events-section-heading"><div><div className="eyebrow">FONTE OFICIAL • EPIC GAMES</div><h2>AGENDA <span>COMPETITIVA.</span></h2><p>Consulte os torneios e copas anunciados pela Epic. A programação e os horários podem mudar.</p></div><a href={`https://www.fortnite.com/competitive/schedule?lang=pt-BR&region=${scheduleRegion}`} target="_blank" rel="noreferrer">ABRIR AGENDA ↗</a></div>
      <div className="events-official-toolbar"><label htmlFor="events-region">REGIÃO</label><select id="events-region" value={scheduleRegion} onChange={e => setScheduleRegion(e.target.value)}><option value="BR">Brasil</option><option value="NAE">América do Norte - Leste</option><option value="NAW">América do Norte - Oeste</option><option value="EU">Europa</option><option value="ASIA">Ásia</option><option value="OCE">Oceania</option><option value="ME">Oriente Médio</option></select></div>
      <div className="events-iframe-wrap"><iframe title="Calendário oficial competitivo do Fortnite" src={`https://www.fortnite.com/competitive/schedule?lang=pt-BR&region=${scheduleRegion}`} loading="lazy" /></div>
      <p className="events-note">Se o calendário não carregar, use o link para abrir a programação oficial em outra aba.</p>
    </section>

    <section className="events-section personal-events-section" id="meu-calendario">
      <div className="events-section-heading"><div><div className="eyebrow">SUA AGENDA PARTICULAR</div><h2>MEU <span>CALENDÁRIO.</span></h2><p>Salve torneios, encontros, watch parties e eventos para acompanhar. Seus registros são privados.</p></div></div>
      <div className="events-layout">
        <form className="events-form" onSubmit={addEvent}>
          <div className="eyebrow">NOVO EVENTO</div><h3>ADICIONAR À AGENDA</h3>
          <label>Nome do evento<input value={title} onChange={e => setTitle(e.target.value)} minLength={3} maxLength={100} required placeholder="Ex.: Copa ranqueada de sábado" /></label>
          <div className="events-form-row"><label>Tipo<select value={eventType} onChange={e => setEventType(e.target.value)}><option value="tournament">Torneio</option><option value="community">Evento da comunidade</option><option value="watchparty">Watch party</option><option value="other">Outro</option></select></label><label>Região<select value={region} onChange={e => setRegion(e.target.value)}>{regions.map(value => <option key={value} value={value}>{value}</option>)}</select></label></div>
          <div className="events-form-row"><label>Data<input type="date" value={date} onChange={e => setDate(e.target.value)} required /></label><label>Horário<input type="time" value={time} onChange={e => setTime(e.target.value)} required /></label></div>
          <label>Observações<textarea value={notes} onChange={e => setNotes(e.target.value)} maxLength={500} rows={3} placeholder="Formato, premiação, equipe ou lembrete..." /></label>
          <label>Link (opcional)<input type="url" value={link} onChange={e => setLink(e.target.value)} placeholder="https://..." /></label>
          {error && <p className="events-error">{error}</p>}
          <button className="account-submit" type="submit" disabled={saving}>{saving ? "SALVANDO..." : "＋ SALVAR EVENTO"}</button>
          <small>Os eventos adicionados aqui ficam visíveis somente na sua conta.</small>
        </form>
        <div className="events-list-panel">
          <div className="events-list-tabs"><button className={!showPast ? "active" : ""} onClick={() => setShowPast(false)}>PRÓXIMOS ({upcoming.length})</button><button className={showPast ? "active" : ""} onClick={() => setShowPast(true)}>PASSADOS ({past.length})</button></div>
          {loading ? <div className="catalog-state">CARREGANDO CALENDÁRIO...</div> : visible.length === 0 ? <div className="events-empty"><span>📅</span><h3>{showPast ? "NENHUM EVENTO PASSADO" : "SUA AGENDA ESTÁ LIVRE"}</h3><p>{showPast ? "Os eventos que já aconteceram aparecerão aqui." : "Adicione um torneio ou evento para começar a organizar sua agenda."}</p></div> : <div className="events-list">{visible.map(event => <article className="personal-event-card" key={event.id}>
            <div className="event-date-block"><b>{new Date(event.starts_at).toLocaleDateString("pt-BR", { day: "2-digit" })}</b><span>{new Date(event.starts_at).toLocaleDateString("pt-BR", { month: "short" }).replace(".", "").toUpperCase()}</span></div>
            <div className="personal-event-info"><span className="rarity-label">{typeLabels[event.event_type] || "EVENTO"} • {event.region}</span><h3>{event.title}</h3><p>🕒 {formatDate(event.starts_at)} • {formatTime(event.starts_at)}</p>{event.notes && <small>{event.notes}</small>}{event.link && <a href={event.link} target="_blank" rel="noreferrer">ABRIR LINK ↗</a>}</div>
            <button className="event-delete" onClick={() => deleteEvent(event.id)} aria-label={"Remover " + event.title}>×</button>
          </article>)}</div>}
        </div>
      </div>
    </section>
    <footer className="catalog-footer">LOOTIX • Agenda competitiva oficial e calendário pessoal privado. Projeto independente, sem afiliação com a Epic Games.</footer>
  </main>;
}
