"use client";

import { useEffect, useMemo, useState } from "react";

type Poi = { id?: string; name: string; location?: { x?: number; y?: number }; category?: string };
export default function MapPage() {
  const [payload, setPayload] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Poi | null>(null);
  const [showLabels, setShowLabels] = useState(true);
  const [category, setCategory] = useState("all");
  const [zoom, setZoom] = useState(1);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [routeIds, setRouteIds] = useState<string[]>([]);
  const [dropId, setDropId] = useState("");

  useEffect(() => {
    try { setFavorites(JSON.parse(localStorage.getItem("lootix-map-favorites") || "[]")); } catch { setFavorites([]); }
    try { setDropId(localStorage.getItem("lootix-map-drop") || ""); } catch { setDropId(""); }
    try { setRouteIds(JSON.parse(localStorage.getItem("lootix-map-route") || "[]")); } catch { setRouteIds([]); }
  }, []);

  useEffect(() => {
    try { localStorage.setItem("lootix-map-favorites", JSON.stringify(favorites)); } catch {}
  }, [favorites]);

  useEffect(() => {
    try { if (dropId) localStorage.setItem("lootix-map-drop", dropId); else localStorage.removeItem("lootix-map-drop"); } catch {}
  }, [dropId]);

  useEffect(() => {
    try { localStorage.setItem("lootix-map-route", JSON.stringify(routeIds)); } catch {}
  }, [routeIds]);

  useEffect(() => {
    fetch("/api/map").then(async response => {
      if (!response.ok) throw new Error("Não foi possível carregar o mapa.");
      setPayload(await response.json());
    }).catch(err => setError(err.message)).finally(() => setLoading(false));
  }, []);

  const data = payload?.data ?? payload;
  const pois: Poi[] = useMemo(() => Array.isArray(data?.pois) ? data.pois : [], [data]);
  const image = data?.images?.pois ?? data?.images?.blank ?? data?.image ?? "";
  const categories = Array.from(new Set(pois.map(poi => poi.category).filter((value): value is string => Boolean(value)))).sort((a,b)=>a.localeCompare(b,"pt-BR"));
  const filtered = pois.filter(poi =>
    (poi.name ?? "").toLocaleLowerCase("pt-BR").includes(query.toLocaleLowerCase("pt-BR")) &&
    (category === "all" || poi.category === category)
  );
  const poiKey = (poi: Poi) => poi.id || poi.name;
  const isFavorite = (poi: Poi) => favorites.includes(poiKey(poi));
  const isInRoute = (poi: Poi) => routeIds.includes(poiKey(poi));
  const routePois = routeIds.map(id => pois.find(poi => poiKey(poi) === id)).filter((poi): poi is Poi => Boolean(poi));
  const dropPoi = pois.find(poi => poiKey(poi) === dropId);
  const plannedStops = [...(dropPoi ? [dropPoi] : []), ...routePois.filter(poi => poiKey(poi) !== dropId)];
  const toggleFavorite = (poi: Poi) => setFavorites(current => current.includes(poiKey(poi)) ? current.filter(id => id !== poiKey(poi)) : [...current, poiKey(poi)]);
  const toggleRoute = (poi: Poi) => setRouteIds(current => current.includes(poiKey(poi)) ? current.filter(id => id !== poiKey(poi)) : [...current, poiKey(poi)]);
  const normalize = (value: number | undefined) => {
    if (typeof value !== "number") return 50;
    return value >= 0 && value <= 1 ? value * 100 : Math.max(0, Math.min(100, value / 1000 * 100));
  };

  return (
    <main className="catalog-page map-page">
      <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><a className="back-link" href="/">← VOLTAR AO INÍCIO</a></header>
      <section className="catalog-hero"><div className="eyebrow">FERRAMENTA LOOTIX • ILHA ATUAL</div><h1>EXPLORE A <span>ILHA.</span></h1><p>Pesquise locais, selecione pontos de interesse e monte sua estratégia. O mapa e os nomes dos locais vêm dos dados públicos da Fortnite-API.</p></section>
      <div className="map-toolbar"><input className="catalog-search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Buscar local..." aria-label="Buscar local no mapa" /><select className="map-category-select" value={category} onChange={event=>setCategory(event.target.value)} aria-label="Filtrar categoria"><option value="all">Todas as categorias</option>{categories.map(value=><option key={value} value={value}>{value}</option>)}</select><button className={showLabels ? "map-toggle active" : "map-toggle"} onClick={() => setShowLabels(value => !value)}>{showLabels ? "OCULTAR NOMES" : "MOSTRAR NOMES"}</button></div>
      {loading && <p className="catalog-state">Carregando mapa e pontos de interesse...</p>}
      {error && <p className="catalog-state">{error} Tente novamente mais tarde.</p>}
      {!loading && !error && (
        <section className="map-layout">
          <div className="map-stage">
            <div className="map-zoom-controls"><button onClick={()=>setZoom(value=>Math.min(2.5,Number((value+0.25).toFixed(2))))} aria-label="Aumentar zoom">+</button><span>{Math.round(zoom*100)}%</span><button onClick={()=>setZoom(value=>Math.max(1,Number((value-0.25).toFixed(2))))} aria-label="Diminuir zoom" disabled={zoom<=1}>−</button><button onClick={()=>setZoom(1)} aria-label="Redefinir zoom">↺</button></div>
            <div className="map-canvas" style={{transform:"scale("+zoom+")"}}>
            {image && plannedStops.length > 1 && <svg className="map-route-overlay" viewBox="0 0 100 100" preserveAspectRatio="none" aria-label="Trajeto planejado"><polyline points={plannedStops.map(poi=>normalize(poi.location?.x)+","+normalize(poi.location?.y)).join(" ")} fill="none" stroke="#39d5e8" strokeWidth="0.65" strokeDasharray="1.5 1" vectorEffect="non-scaling-stroke" /></svg>}
            {image ? <img className="island-map-image" src={image} alt="Mapa atual do Fortnite" /> : <div className="map-fallback">MAPA INDISPONÍVEL</div>}
            {image && filtered.map((poi, index) => {
              const x = normalize(poi.location?.x);
              const y = normalize(poi.location?.y);
              const active = selected?.name === poi.name;
              return <button key={poi.id ?? poi.name ?? index} className={(active ? "poi-marker selected" : "poi-marker") + (isInRoute(poi) ? " route-stop" : "") + (isFavorite(poi) ? " favorite" : "") + (dropId === poiKey(poi) ? " drop-point" : "")} style={{ left: x + "%", top: y + "%" }} onClick={() => setSelected(poi)} title={poi.name} aria-label={"Selecionar " + poi.name}><span />{showLabels && <em>{poi.name}</em>}</button>;
            })}
            </div>
          </div>
          <aside className="poi-panel"><div className="poi-panel-head"><span className="eyebrow">PONTOS DE INTERESSE</span><b>{filtered.length}</b></div><p className="poi-filter-note">Mostrando {filtered.length} de {pois.length} locais da ilha</p>
            {selected ? <div className="poi-selected"><small>LOCAL SELECIONADO</small><h2>{selected.name}</h2><div className="poi-action-row"><button onClick={()=>setDropId(poiKey(selected))}>{dropId === poiKey(selected) ? "✦ POUSO DEFINIDO" : "✦ DEFINIR POUSO"}</button><button onClick={()=>toggleFavorite(selected)}>{isFavorite(selected) ? "★ SALVO" : "☆ FAVORITAR"}</button><button onClick={()=>toggleRoute(selected)}>{isInRoute(selected) ? "− REMOVER ROTA" : "+ ADICIONAR À ROTA"}</button></div><button onClick={() => setSelected(null)}>LIMPAR SELEÇÃO</button></div> : <p className="poi-hint">Selecione um marcador no mapa ou escolha um local na lista.</p>}
            <div className="poi-list">{filtered.map((poi, index) => <button key={poi.id ?? poi.name ?? index} className={selected?.name === poi.name ? "poi-list-item active" : "poi-list-item"} onClick={() => setSelected(poi)}><span>{poi.name}</span><b>{isFavorite(poi) ? "★" : isInRoute(poi) ? "➜" : "↗"}</b></button>)}</div>
            <section className="map-planner"><div className="poi-panel-head"><span className="eyebrow">PLANO DE POUSO & ROTA</span><b>{plannedStops.length}</b></div><p className="poi-hint">Defina o pouso e adicione paradas. A linha conecta os pontos cadastrados pela API.</p>{dropPoi && <div className="map-drop-card"><small>POUSO ESCOLHIDO</small><strong>✦ {dropPoi.name}</strong><button onClick={()=>setDropId("")}>ALTERAR / LIMPAR</button></div>}{routePois.filter(poi=>poiKey(poi)!==dropId).map((poi,index)=><div className="map-route-stop" key={poiKey(poi)}><span>{index+1}. {poi.name}</span><button onClick={()=>toggleRoute(poi)} aria-label={"Remover "+poi.name}>×</button></div>)}{routePois.length>0 && <button className="map-clear-route" onClick={()=>setRouteIds([])}>LIMPAR PARADAS</button>}{(dropPoi || routePois.length>0) && <button className="map-clear-route" onClick={()=>{setDropId("");setRouteIds([]);}}>LIMPAR PLANO COMPLETO</button>}</section>
            <section className="map-favorites"><div className="poi-panel-head"><span className="eyebrow">LOCAIS FAVORITOS</span><b>{favorites.length}</b></div>{pois.filter(isFavorite).map(poi=><button className="poi-list-item" key={poiKey(poi)} onClick={()=>setSelected(poi)}><span>{poi.name}</span><b>★</b></button>)}{favorites.length===0 && <p className="poi-hint">Toque em um local e favorite para salvá-lo neste dispositivo.</p>}</section>
          </aside>
        </section>
      )}
      {!loading && !error && pois.length === 0 && <p className="catalog-state">A API não retornou pontos de interesse para o mapa atual.</p>}
      <footer className="catalog-footer">Dados e imagens do mapa: Fortnite-API.com. LOOTIX é um projeto independente, não afiliado à Epic Games.</footer>
    </main>
  );
}
