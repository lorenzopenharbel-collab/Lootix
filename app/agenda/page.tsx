"use client";

import { useState } from "react";

export default function AgendaPage() {
  const [region, setRegion] = useState("BR");
  const scheduleUrl = `https://www.fortnite.com/competitive/schedule?lang=pt-BR&region=${region}`;
  return (
    <main className="catalog-page agenda-page">
      <header className="catalog-nav">
        <a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a>
        <div className="collection-nav"><a href="/eventos">MEU CALENDÁRIO</a><a className="back-link" href="/">← INÍCIO</a></div>
      </header>
      <section className="catalog-hero">
        <div className="eyebrow">CALENDÁRIO COMPETITIVO • FONTE OFICIAL</div>
        <h1>AGENDA <span>DA ILHA.</span></h1>
        <p>Veja os torneios, copas e sessões competitivas do Fortnite. A programação é exibida diretamente da agenda oficial da Epic Games e pode mudar a qualquer momento.</p>
      </section>
      <section className="agenda-toolbar">
        <label htmlFor="agenda-region">REGIÃO</label>
        <select id="agenda-region" value={region} onChange={event => setRegion(event.target.value)}>
          <option value="BR">Brasil (BR)</option>
          <option value="NAE">América do Norte - Leste</option>
          <option value="NAW">América do Norte - Oeste</option>
          <option value="EU">Europa</option>
          <option value="ASIA">Ásia</option>
          <option value="OCE">Oceania</option>
          <option value="ME">Oriente Médio</option>
        </select>
        <a href={scheduleUrl} target="_blank" rel="noreferrer">ABRIR AGENDA OFICIAL ↗</a>
      </section>
      <section className="agenda-frame-wrap">
        <iframe title="Agenda oficial de torneios do Fortnite" src={scheduleUrl} loading="lazy" />
      </section>
      <p className="agenda-note">Se o calendário não carregar dentro desta página, use o botão “Abrir agenda oficial”. Os horários e a disponibilidade dos torneios são definidos pela Epic Games.</p>
      <footer className="catalog-footer">Fonte: Fortnite Competitivo — Epic Games. LOOTIX é um projeto independente de fãs e não é afiliado, patrocinado ou endossado pela Epic Games.</footer>
    </main>
  );
}
