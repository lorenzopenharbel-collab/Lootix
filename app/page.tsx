"use client";

import { useState } from "react";
import DailyDrop from "./daily-drop";

const sections = [
  { icon: "📡", title: "LOOTIX LIVE", desc: "Acompanhe notícias Fortnite, destaques da loja e atividades da comunidade em uma central.", href: "/live", tag: "CENTRAL AO VIVO" },
  { icon: "🗺️", title: "Mapa", desc: "Explore o mapa, descubra locais e planeje sua próxima partida.", href: "/mapa", tag: "MAPA INTERATIVO" },
  { icon: "🎮", title: "Central de partidas", desc: "Registre resultados, eliminações, pousos e acompanhe seu desempenho.", href: "/partidas", tag: "MATCH CENTER" },
  { icon: "👕", title: "Skins & cosméticos", desc: "Explore skins, picaretas, emotes e todos os acessórios.", href: "/cosmeticos", tag: "CATÁLOGO COMPLETO" },
  { icon: "🎒", title: "LOOTIX Locker 2.0", desc: "Organize seu inventário, acompanhe raridades e descubra seu progresso em conjuntos.", href: "/minha-colecao", tag: "INVENTÁRIO INTELIGENTE" },
  { icon: "⚔️", title: "Comparar coleções", desc: "Compare seus cosméticos com os de outros jogadores e descubra o que falta.", href: "/comparar", tag: "DESAFIO ENTRE JOGADORES" },
  { icon: "🏆", title: "Ranking", desc: "Veja quem são os maiores colecionadores da comunidade LOOTIX.", href: "/ranking", tag: "HALL DOS COLECIONADORES" },
  { icon: "👑", title: "Ranking de Criadores", desc: "Suba de divisão, conquiste pontos e entre para o Hall da Fama dos combos.", href: "/ranking-criadores", tag: "CREATOR HALL OF FAME" },
  { icon: "🎯", title: "Missões de Criadores", desc: "Complete objetivos semanais, acompanhe seus resultados e conquiste títulos comunitários.", href: "/missoes-criador", tag: "LOOTIX CREATOR MISSIONS" },
  { icon: "🎁", title: "Recompensas de Criadores", desc: "Resgate emblemas e títulos, monte seu inventário e equipe suas conquistas.", href: "/recompensas-criador", tag: "CREATOR REWARDS" },
  { icon: "🏆", title: "Creator Awards", desc: "Descubra os criadores que estão brilhando nas premiações da comunidade.", href: "/creator-awards", tag: "LOOTIX CREATOR AWARDS" },
  { icon: "🏛️", title: "Creator Hall of Fame", desc: "Conheça os recordistas históricos e os maiores criadores da comunidade LOOTIX.", href: "/creator-hall-of-fame", tag: "LOOTIX LEGENDS" },
  { icon: "🎨", title: "Creator Events", desc: "Participe de desafios semanais, publique suas criações e vote nos combos da comunidade.", href: "/creator-events", tag: "LOOTIX CREATOR EVENTS" },
  { icon: "⚔️", title: "Liga LOOTIX", desc: "Suba de divisão, acompanhe seu XP e dispute o topo da comunidade.", href: "/liga", tag: "LIGA COMPETITIVA" },
  { icon: "🎖️", title: "Conquistas", desc: "Desbloqueie medalhas ao aumentar sua coleção e explorar categorias.", href: "/conquistas", tag: "DESAFIOS DO JOGADOR" },
  { icon: "⚡", title: "Desafios semanais", desc: "Complete missões que se renovam e acompanhe o desafio da temporada.", href: "/desafios", tag: "MISSÕES DA COMUNIDADE" },
  { icon: "🛍️", title: "Loja", desc: "Acompanhe os itens disponíveis e os preços em V-Bucks.", href: "/loja", tag: "ATUALIZADA AO VIVO" },
  { icon: "⚡", title: "Calculadora de XP", desc: "Calcule quanto falta para alcançar seu próximo objetivo.", href: "#xp", tag: "FERRAMENTA" },
  { icon: "📅", title: "Agenda", desc: "Consulte torneios e sessões competitivas oficiais do Fortnite.", href: "/agenda", tag: "AGENDA OFICIAL" },
  { icon: "🏟️", title: "Eventos", desc: "Acompanhe torneios e organize seu calendário pessoal de eventos.", href: "/eventos", tag: "CALENDÁRIO DA COMUNIDADE" },
  { icon: "🤝", title: "Amigos", desc: "Veja seus amigos, solicitações e quem está online.", href: "/amigos", tag: "LOOTIX FRIENDS" },
  { icon: "💬", title: "Mensagens", desc: "Converse em particular com outros jogadores da comunidade.", href: "/mensagens", tag: "CHAT LOOTIX" },
  { icon: "🧩", title: "Combo Community", desc: "Descubra, curta, comente e remixe combinações criadas por jogadores.", href: "/combo-community", tag: "COMUNIDADE CRIATIVA" },
  { icon: "🧪", title: "Skin Lab", desc: "Monte combos com skins, picaretas, acessórios, asas-deltas e emotes.", href: "/skin-lab", tag: "LOOTIX CREATIVE LAB" },
  { icon: "🖼️", title: "Vitrines de jogadores", desc: "Exiba seus seis cosméticos favoritos em uma página compartilhável.", href: "/perfil", tag: "LOOTIX SHOWCASE" },
  { icon: "✍️", title: "Creator Hub", desc: "Publique guias, dicas, estratégias e combinações criadas por jogadores.", href: "/creator-hub", tag: "CRIE & COMPARTILHE" },
  { icon: "🔎", title: "Descobrir jogadores", desc: "Encontre novos jogadores, colecionadores e futuras squads.", href: "/discover", tag: "LOOTIX DISCOVER" },
  { icon: "👥", title: "LOOTIX Social", desc: "Encontre jogadores, siga perfis e acompanhe o feed da comunidade.", href: "/social", tag: "REDE SOCIAL LOOTIX" },
  { icon: "🛡️", title: "Clãs LOOTIX", desc: "Funde seu clã, recrute jogadores, abra o chat e suba no ranking.", href: "/clans", tag: "LOOTIX CLANS" },
  { icon: "🛡️", title: "Equipes", desc: "Acesse o sistema clássico de equipes e esquadrões.", href: "/equipes", tag: "SQUADS LOOTIX" },
  { icon: "⚔️", title: "LOOTIX Clan Wars", desc: "Crie rivalidades entre clãs, combine confrontos e registre resultados.", href: "/clan-wars", tag: "GUERRAS DE CLÃS" },
  { icon: "🚀", title: "Meu progresso", desc: "Suba de nível, acompanhe suas missões e evolua como colecionador.", href: "/progresso", tag: "NÍVEIS & MISSÕES" },
  { icon: "🎟️", title: "Passe de temporada", desc: "Avance por 20 níveis e desbloqueie recompensas exclusivas LOOTIX.", href: "/temporadas", tag: "TEMPORADA 01" },
  { icon: "🎨", title: "Personalizar LOOTIX", desc: "Mude as cores da plataforma com temas como Cubo Kevin e Peixoto.", href: "/configuracoes", tag: "SEU ESTILO" },
  { icon: "📰", title: "Notícias", desc: "Novidades, atualizações e informações da comunidade.", href: "/noticias", tag: "DADOS AO VIVO" },
  { icon: "📡", title: "Radar de novidades", desc: "Veja os comunicados da ilha e destaques da loja em um só lugar.", href: "/novidades", tag: "CENTRAL DE ATUALIZAÇÕES" }
];

export default function Home() {
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState("50");
  const [target, setTarget] = useState("100");
  const [xp, setXp] = useState("80000");
  const filtered = sections.filter((item) => (item.title + " " + item.desc).toLowerCase().includes(query.toLowerCase()));
  const remaining = Math.max(0, (Number(target) - Number(level)) * 80000 - Number(xp));

  return (
    <main>
      <div className="topline"><span>✦ CENTRAL DA COMUNIDADE</span><span>PROJETO INDEPENDENTE • NÃO OFICIAL</span></div>
      <header className="navbar">
        <a className="brand" href="#"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a>
        <nav>
          <a href="#explorar">Explorar</a><a href="/live">LOOTIX LIVE</a><a href="/cosmeticos">Cosméticos</a><a href="/minha-colecao">Minha coleção</a><a href="/comparar">Comparar</a><a href="/ranking">Ranking</a><a href="/liga">Liga</a><a href="/conquistas">Conquistas</a><a href="/desafios">Desafios</a><a href="/perfil">Meu perfil</a><a href="/mapa">Mapa</a><a href="/partidas">Partidas</a><a href="/loja">Loja</a><a href="/noticias">Notícias</a><a href="/novidades">Radar</a><a href="/agenda">Agenda</a><a href="/eventos">Eventos</a><a href="/creator-hub">Criadores</a><a href="/missoes-criador">Missões Creator</a><a href="/recompensas-criador">Recompensas Creator</a><a href="/creator-awards">Creator Awards</a><a href="/discover">Descobrir</a><a href="/social">Social</a><a href="/mensagens">Mensagens</a><a href="/equipes">Equipes</a><a href="/clans">Clãs</a><a href="/clan-wars">Confrontos</a><a href="/progresso">Meu progresso</a><a href="/temporadas">Temporadas</a><a href="/configuracoes">Personalizar</a><a href="#xp">Calculadora XP</a>
        </nav>
        <a className="nav-cta" href="#explorar">Explorar agora <span>↗</span></a>
        <div className="mobile-dock"><a href="/mapa"><span>⌖</span>MAPA</a><a href="/cosmeticos"><span>✦</span>ITENS</a><a href="/minha-colecao"><span>▣</span>COLEÇÃO</a><a href="/loja"><span>◈</span>LOJA</a><a href="/perfil"><span>◎</span>PERFIL</a></div>
      </header>

      <section className="hero">
        <div className="hero-grid" />
        <div className="hero-copy">
          <div className="eyebrow"><span className="pulse" /> SEU UNIVERSO FORTNITE, EM UM SÓ LUGAR</div>
          <h1>CAIA NA ILHA.<br /><span>DOMINE O LOOT.</span></h1>
          <p>Seu ponto de encontro para explorar o mapa, descobrir cosméticos, montar sua coleção e acompanhar a loja.</p>
          <div className="hero-actions"><a className="button-primary" href="#explorar">Explorar LOOTIX <span>→</span></a><a className="button-ghost" href="#xp">Calcular meu XP</a></div>
          <div className="hero-note"><span>✦</span> Feito por fãs, para fãs. Sempre em evolução.</div>
        </div>
        <div className="hero-art" aria-label="Arte abstrata temática de jogo">
          <div className="orb orb-one" /><div className="orb orb-two" /><div className="island"><div className="island-top" /><div className="island-rock" /><div className="island-light" /></div>
          <div className="float-card card-a"><span>⚡</span><div><b>XP TRACKER</b><small>Seu progresso</small></div></div>
          <div className="float-card card-b"><span>🎒</span><div><b>LOOT DROP</b><small>Novas descobertas</small></div></div>
          <div className="hero-stamp">DROP<br /><b>IN</b></div>
        </div>
        <div className="hero-bottom"><span>01 / HUB DO JOGADOR</span><span>MAPA • ITENS • XP • NOTÍCIAS</span><span>SCROLL PARA EXPLORAR ↓</span></div>
      </section>

      <section className="ticker"><div>MAPA INTERATIVO <i>✦</i> COSMÉTICOS <i>✦</i> LOJA <i>✦</i> XP & MISSÕES <i>✦</i> EVENTOS <i>✦</i> NOTÍCIAS <i>✦</i> MAPA INTERATIVO <i>✦</i> COSMÉTICOS <i>✦</i> LOJA <i>✦</i></div></section>

      <DailyDrop />

      <section className="launch-ribbon" aria-label="Lançamento LOOTIX">
        <div className="launch-ribbon-mark">✦ DROP IN</div>
        <div><small>O PRÓXIMO NÍVEL DA COMUNIDADE</small><strong>LOOTIX CHEGA HOJE • 30.11.2026</strong></div>
        <a href="#explorar">EXPLORAR AGORA <span>↗</span></a>
      </section>

      <section className="visual-showcase">
        <div className="visual-heading"><div><div className="eyebrow">EXPLORE A ILHA</div><h2>SEU UNIVERSO.<br /><span>EM ALTA DEFINIÇÃO.</span></h2></div><p>Da coleção ao campo de batalha: cada descoberta merece destaque.</p></div>
        <div className="visual-grid">
          <a className="visual-tile visual-map" href="/mapa"><div className="visual-art map-art"><div className="map-ring ring-one"/><div className="map-ring ring-two"/><div className="map-land land-one"/><div className="map-land land-two"/><span className="map-pin pin-one">✦</span><span className="map-pin pin-two">⌖</span><span className="map-pin pin-three">◆</span></div><div className="visual-tile-copy"><small>01 / EXPLORAÇÃO</small><b>MAPA DA ILHA</b><span>Descubra cada ponto de interesse ↗</span></div></a>
          <a className="visual-tile visual-skins" href="/cosmeticos"><div className="visual-art skin-art"><div className="skin-halo"/><div className="skin-diamond">✦</div><div className="skin-orbit orbit-a"/><div className="skin-orbit orbit-b"/><span className="skin-chip chip-a">RARO</span><span className="skin-chip chip-b">LENDÁRIO</span></div><div className="visual-tile-copy"><small>02 / PERSONALIZAÇÃO</small><b>SKINS & COSMÉTICOS</b><span>Monte uma coleção lendária ↗</span></div></a>
          <a className="visual-tile visual-arena" href="/clan-wars"><div className="visual-art arena-art"><div className="arena-grid-lines"/><div className="arena-vs"><b>LOOT</b><span>VS</span><b>IX</b></div><div className="arena-light light-a"/><div className="arena-light light-b"/></div><div className="visual-tile-copy"><small>03 / COMPETIÇÃO</small><b>ARENA LOOTIX</b><span>Organize confrontos entre clãs ↗</span></div></a>
        </div>
      </section>

      <section className="mission-banner"><div className="mission-backdrop"><div className="mission-sun"/><div className="mission-ridge ridge-back"/><div className="mission-ridge ridge-front"/><div className="mission-beam"/></div><div className="mission-content"><div className="eyebrow"><span className="pulse"/> CENTRAL DE MISSÕES LOOTIX</div><h2>SUBA DE NÍVEL.<br/><span>DEIXE SUA MARCA.</span></h2><p>Transforme suas descobertas em progresso. Acompanhe objetivos, conquistas e sua evolução em um só lugar.</p><div className="mission-actions"><a href="/progresso">VER MEU PROGRESSO <b>↗</b></a><a href="/temporadas">VER PASSE DA TEMPORADA <b>↗</b></a><a href="/desafios">EXPLORAR DESAFIOS <b>↗</b></a></div></div><div className="mission-emblem"><div className="emblem-ring"><span>✦</span><b>L</b><small>LOOTIX • PLAYER</small></div><div className="emblem-level">XP <strong>UP</strong></div></div></section>

      <section className="content-section" id="explorar">
        <div className="section-heading"><div><div className="eyebrow">SEU KIT DE SOBREVIVÊNCIA</div><h2>TUDO QUE VOCÊ<br /><span>PRECISA SABER.</span></h2></div><p>Uma central feita para deixar sua experiência mais organizada. Escolha uma área e comece a explorar.</p></div>
        <div className="search-wrap"><span>⌕</span><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="O que você está procurando?" aria-label="Buscar ferramentas" /><kbd>BUSCAR</kbd></div>
        <div className="feature-grid">
          {filtered.map((item, index) => <a className="feature-card" href={item.href} key={item.title}><div className="feature-top"><span className="feature-icon">{item.icon}</span><span className="feature-tag">{item.tag}</span></div><div><h3>{item.title}</h3><p>{item.desc}</p></div><div className="feature-link">ABRIR ÁREA <span>↗</span></div><div className="card-number">0{index + 1}</div></a>)}
          {filtered.length === 0 && <p className="empty-state">Nenhuma área encontrada. Tente outra busca.</p>}
        </div>
      </section>

      <section className="xp-section" id="xp">
        <div className="xp-copy"><div className="eyebrow">FERRAMENTA LOOTIX</div><h2>SEU PRÓXIMO<br /><span>NÍVEL COMEÇA AQUI.</span></h2><p>Faça uma estimativa de XP para planejar sua evolução no passe. A ferramenta usa uma estimativa configurável e não consulta sua conta do jogo.</p></div>
        <div className="xp-calculator"><div className="calc-title"><span>⚡</span><div><b>CALCULADORA DE XP</b><small>SIMULADOR DE PROGRESSO</small></div><span className="calc-live">BETA</span></div><div className="calc-fields"><label>NÍVEL ATUAL<input type="number" min="1" value={level} onChange={e => setLevel(e.target.value)} /></label><label>NÍVEL DESEJADO<input type="number" min="1" value={target} onChange={e => setTarget(e.target.value)} /></label><label className="wide">XP JÁ ACUMULADO NO NÍVEL<input type="number" min="0" value={xp} onChange={e => setXp(e.target.value)} /></label></div><div className="calc-result"><small>XP ESTIMADO RESTANTE</small><strong>{remaining.toLocaleString("pt-BR")}</strong><span>XP para alcançar o nível {target || "—"}</span></div><p className="calc-disclaimer">Estimativa ilustrativa: o XP real necessário pode variar conforme a temporada e as regras do passe.</p></div>
      </section>

      <section className="coming-section" id="mapa"><div className="coming-icon">🧭</div><div><div className="eyebrow">PRÓXIMA PARADA</div><h2>O MAPA ESTÁ<br /><span>LIBERADO.</span></h2><p>Explore a ilha atual, pesquise pontos de interesse e selecione locais diretamente no mapa interativo.</p></div><div className="coming-side"><span>ROADMAP</span><b>01 — ESTRUTURA</b><b>02 — CATÁLOGO & LOJA</b><b>03 — MAPA INTERATIVO</b><b>04 — PRÓXIMAS FERRAMENTAS</b></div></section>

      <footer><a className="brand" href="#"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><p>Projeto independente de fãs. Não é afiliado, patrocinado ou endossado pela Epic Games.</p><span>© 2026 LOOTIX • FEITO PARA A COMUNIDADE</span></footer>
    </main>
  );
}