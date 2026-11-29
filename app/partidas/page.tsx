"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";

type Match = { id:string; date:string; mode:string; result:string; placement:number; eliminations:number; landing:string; notes:string };
const KEY="lootix-match-history-v1";
export default function MatchCenterPage(){
 const [matches,setMatches]=useState<Match[]>([]);
 const [ready,setReady]=useState(false);
 const [date,setDate]=useState(new Date().toISOString().slice(0,10));
 const [mode,setMode]=useState("Battle Royale");
 const [result,setResult]=useState("Vitória Royale");
 const [placement,setPlacement]=useState("1");
 const [eliminations,setEliminations]=useState("5");
 const [landing,setLanding]=useState("");
 const [notes,setNotes]=useState("");
 const [filter,setFilter]=useState("Todas");
 useEffect(()=>{try{const saved=JSON.parse(localStorage.getItem(KEY)||"[]");if(Array.isArray(saved))setMatches(saved);}catch{}setReady(true);},[]);
 useEffect(()=>{if(ready){try{localStorage.setItem(KEY,JSON.stringify(matches));}catch{}}},[matches,ready]);
 const stats=useMemo(()=>({played:matches.length,wins:matches.filter(m=>m.result==="Vitória Royale").length,elims:matches.reduce((n,m)=>n+m.eliminations,0),avg:matches.length?matches.reduce((n,m)=>n+m.placement,0)/matches.length:0}),[matches]);
 const visible=matches.filter(m=>filter==="Todas"||m.result===filter).sort((a,b)=>b.date.localeCompare(a.date));
 function addMatch(e:FormEvent){e.preventDefault();const p=Math.max(1,Math.min(100,Number(placement)||1));const k=Math.max(0,Math.min(99,Number(eliminations)||0));setMatches(current=>[{id:Date.now().toString(),date,mode,result,placement:p,eliminations:k,landing:landing.trim(),notes:notes.trim()},...current]);setLanding("");setNotes("");}
 function removeMatch(id:string){setMatches(current=>current.filter(m=>m.id!==id));}
 function exportHistory(){const blob=new Blob([JSON.stringify(matches,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="lootix-historico-de-partidas.json";a.click();URL.revokeObjectURL(url);}
 return <main className="catalog-page match-page">
  <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><a className="back-link" href="/">← VOLTAR AO INÍCIO</a></header>
  <section className="catalog-hero"><div className="eyebrow">LOOTIX • CENTRAL DO JOGADOR</div><h1>MATCH <span>CENTER.</span></h1><p>Registre suas partidas, acompanhe sua evolução e descubra quais estratégias funcionam melhor para você.</p></section>
  <section className="match-stat-grid">
   <article className="match-stat"><small>PARTIDAS REGISTRADAS</small><strong>{stats.played}</strong><span>Seu histórico pessoal</span></article>
   <article className="match-stat"><small>VITÓRIAS ROYALE</small><strong>{stats.wins}</strong><span>{stats.played?Math.round(stats.wins/stats.played*100):0}% das partidas</span></article>
   <article className="match-stat"><small>ELIMINAÇÕES</small><strong>{stats.elims}</strong><span>Média {stats.played?(stats.elims/stats.played).toFixed(1):"0.0"} por partida</span></article>
   <article className="match-stat"><small>COLOCAÇÃO MÉDIA</small><strong>{stats.played?stats.avg.toFixed(1):"—"}</strong><span>Quanto menor, melhor</span></article>
  </section>
  <div className="match-columns">
   <form className="match-form" onSubmit={addMatch}><div className="eyebrow">NOVA PARTIDA</div><h2>REGISTRAR <span>RESULTADO.</span></h2>
    <label>DATA<input type="date" value={date} onChange={e=>setDate(e.target.value)} required/></label>
    <label>MODO<select value={mode} onChange={e=>setMode(e.target.value)}><option>Battle Royale</option><option>Construção Zero</option><option>Reload</option><option>Ranques</option><option>Outro</option></select></label>
    <label>RESULTADO<select value={result} onChange={e=>setResult(e.target.value)}><option>Vitória Royale</option><option>Top 5</option><option>Top 10</option><option>Eliminado</option></select></label>
    <div className="match-form-pair"><label>COLOCAÇÃO<input type="number" min="1" max="100" value={placement} onChange={e=>setPlacement(e.target.value)} required/></label><label>ELIMINAÇÕES<input type="number" min="0" max="99" value={eliminations} onChange={e=>setEliminations(e.target.value)} required/></label></div>
    <label>LOCAL DE POUSO<input value={landing} onChange={e=>setLanding(e.target.value)} placeholder="Ex.: local escolhido no mapa"/></label>
    <label>ANOTAÇÕES<textarea value={notes} onChange={e=>setNotes(e.target.value)} rows={3} placeholder="O que funcionou? O que faria diferente?"/></label>
    <button className="match-submit" type="submit">＋ SALVAR PARTIDA</button>
    <p className="match-disclaimer">Registro manual e privado neste dispositivo. A LOOTIX não acessa automaticamente seu histórico da Epic Games.</p>
   </form>
   <section className="match-history"><div className="match-history-head"><div><div className="eyebrow">SEU DESEMPENHO</div><h2>HISTÓRICO <span>DE PARTIDAS.</span></h2></div><button onClick={exportHistory} disabled={!matches.length}>EXPORTAR ↗</button></div>
    <div className="match-filters">{["Todas","Vitória Royale","Top 5","Top 10","Eliminado"].map(v=><button key={v} className={filter===v?"active":""} onClick={()=>setFilter(v)}>{v}</button>)}</div>
    {!ready?<p className="catalog-state">Carregando histórico...</p>:visible.length===0?<div className="match-empty"><span>⌁</span><strong>NENHUMA PARTIDA AINDA</strong><p>Registre seu primeiro resultado para começar seu histórico.</p></div>:<div className="match-record-list">{visible.map(m=><article className="match-record" key={m.id}><div className="match-record-top"><span className={m.result==="Vitória Royale"?"match-win":"match-result"}>{m.result}</span><time>{new Date(m.date+"T12:00:00").toLocaleDateString("pt-BR")}</time><button onClick={()=>removeMatch(m.id)} aria-label="Excluir partida">×</button></div><div className="match-record-stats"><div><small>COLOCAÇÃO</small><b>#{m.placement}</b></div><div><small>ELIMINAÇÕES</small><b>{m.eliminations}</b></div><div><small>MODO</small><b>{m.mode}</b></div></div>{m.landing&&<p>⌖ Pouso: <strong>{m.landing}</strong></p>}{m.notes&&<p className="match-notes">{m.notes}</p>}</article>)}</div>}
   </section>
  </div>
  <footer className="catalog-footer">LOOTIX MATCH CENTER • Dados inseridos pelo próprio jogador • Projeto independente, não afiliado à Epic Games.</footer>
 </main>;
}
