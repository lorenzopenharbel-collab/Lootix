"use client";

const roadmap = [
  { code: "T01", name: "Ascensão da Ilha", state: "EM ANDAMENTO", icon: "🌌", description: "A temporada inaugural da comunidade LOOTIX.", href: "/temporadas", active: true },
  { code: "T02", name: "Horizonte Congelado", state: "EM PREPARAÇÃO", icon: "❄️", description: "Uma nova trilha temática está sendo planejada.", href: "/temporadas", active: false }
];

export default function SeasonHistoryPage() {
  return <main className="profile-page season-page">
    <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/temporadas">PASSE ATUAL</a><a href="/progresso">PROGRESSO</a></div></header>
    <section className="season-hero season-history-hero"><div className="eyebrow">LOOTIX ORIGINAL • CENTRAL DE TEMPORADAS</div><h1>LINHA DO <span>TEMPO.</span></h1><p>Acompanhe a temporada atual, veja o que está sendo preparado e consulte o arquivo quando uma temporada for encerrada.</p><div className="season-status"><span>✦ HISTÓRICO DA COMUNIDADE</span><b>SEM RECOMPENSAS RETROATIVAS AUTOMÁTICAS</b></div></section>
    <section className="season-history-section"><div className="eyebrow">JORNADA LOOTIX</div><h2>TEMPORADAS <span>& EVENTOS.</span></h2><div className="season-timeline">{roadmap.map((item) => <article className={"season-timeline-card " + (item.active ? "active" : "planned")} key={item.code}><div className="season-timeline-icon">{item.icon}</div><div className="season-timeline-copy"><small>{item.code} • {item.state}</small><h3>{item.name}</h3><p>{item.description}</p>{item.active ? <a href={item.href}>ACESSAR PASSE ATUAL ↗</a> : <span className="season-coming-label">CONTEÚDO EM DESENVOLVIMENTO</span>}</div><b className="season-timeline-mark">{item.active ? "01" : "02"}</b></article>)}</div></section>
    <section className="season-history-section season-archive"><div className="eyebrow">REGISTRO OFICIAL LOOTIX</div><h2>ARQUIVO <span>DE TEMPORADAS.</span></h2><div className="season-empty-archive"><div>🗂️</div><h3>O arquivo ainda está vazio.</h3><p>A Temporada 01 é a primeira jornada LOOTIX. Quando ela for encerrada, seus dados de temporada serão exibidos aqui. O histórico não será preenchido com temporadas fictícias.</p><a href="/temporadas">VOLTAR AO PASSE ATUAL ↗</a></div></section>
    <div className="season-links"><a href="/temporadas">PASSE DA TEMPORADA ↗</a><a href="/desafios">MISSÕES ↗</a><a href="/conquistas">CONQUISTAS ↗</a></div>
    <footer className="catalog-footer">LOOTIX • Histórico comunitário independente. Temporadas e recompensas não são oficiais do Fortnite.</footer>
  </main>;
}
