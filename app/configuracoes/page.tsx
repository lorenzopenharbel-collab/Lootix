"use client";

import { useEffect, useState } from "react";

type Theme = "classic" | "kevin" | "peixoto";
const options: { id: Theme; name: string; description: string; colors: string[]; icon: string }[] = [
  { id: "classic", name: "LOOTIX clássico", description: "Azul escuro com verde neon.", colors: ["#0a101b", "#a7f432", "#39d5e8"], icon: "⚡" },
  { id: "kevin", name: "Cubo Kevin", description: "Roxo cósmico, azul elétrico e brilho misterioso.", colors: ["#100d20", "#a78bfa", "#39d5e8"], icon: "🔮" },
  { id: "peixoto", name: "Peixoto", description: "Amarelo dourado, laranja e verde tropical.", colors: ["#17120a", "#facc15", "#fb923c"], icon: "🍌" }
];

export default function SettingsPage() {
  const [theme, setTheme] = useState<Theme>("classic");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("lootix-theme") as Theme | null;
    if (stored && options.some(option => option.id === stored)) setTheme(stored);
  }, []);

  function chooseTheme(next: Theme) {
    setTheme(next);
    localStorage.setItem("lootix-theme", next);
    window.dispatchEvent(new CustomEvent("lootix-theme-change", { detail: next }));
    setSaved(true);
  }

  return <main className="settings-page">
    <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/perfil">MEU PERFIL</a><a href="/minha-colecao">COLEÇÃO</a></div></header>
    <section className="settings-hero">
      <div className="eyebrow">DEIXE A LOOTIX COM A SUA CARA</div>
      <h1>PERSONALIZE<br/><span>SEU UNIVERSO.</span></h1>
      <p>Escolha a identidade visual da plataforma. A mudança é aplicada na hora e fica salva neste navegador.</p>
    </section>
    <section className="settings-section">
      <div className="settings-heading"><div><div className="eyebrow">APARÊNCIA</div><h2>ESCOLHA SEU <span>TEMA.</span></h2><p>Você pode trocar quando quiser. Sua escolha não altera seus dados ou sua coleção.</p></div><span className="settings-live">● VISUALIZAÇÃO AO VIVO</span></div>
      <div className="theme-grid">{options.map(option => <button type="button" key={option.id} className={"theme-card " + (theme === option.id ? "selected" : "")} onClick={() => chooseTheme(option.id)} aria-pressed={theme === option.id}>
        <div className="theme-preview" style={{ background: option.colors[0] }}><div className="theme-preview-top"><i style={{ background: option.colors[1] }}>L</i><span style={{ background: option.colors[1] }}></span><span style={{ background: option.colors[2] }}></span></div><div className="theme-preview-orb" style={{ background: "radial-gradient(circle, " + option.colors[2] + ", " + option.colors[1] + "55 55%, transparent 72%)" }}></div><div className="theme-preview-bar" style={{ background: option.colors[1] }}></div></div>
        <div className="theme-card-info"><div><span className="theme-icon">{option.icon}</span><b>{option.name}</b></div><p>{option.description}</p><div className="theme-swatches">{option.colors.map(color => <i key={color} style={{ background: color }} />)}</div></div>
        <span className="theme-select-label">{theme === option.id ? "✓ TEMA ATIVO" : "USAR ESTE TEMA"}</span>
      </button>)}</div>
      {saved && <p className="settings-saved" role="status">Tema aplicado! Explore a LOOTIX com seu novo visual.</p>}
    </section>
    <section className="settings-shortcuts"><a href="/"><span>⌂</span><b>INÍCIO</b></a><a href="/perfil"><span>◉</span><b>PERFIL</b></a><a href="/equipes"><span>⚔</span><b>EQUIPES</b></a><a href="/confrontos"><span>🏆</span><b>CONFRONTOS</b></a></section>
    <footer className="catalog-footer">LOOTIX • Sua plataforma, seu estilo.</footer>
  </main>;
}
