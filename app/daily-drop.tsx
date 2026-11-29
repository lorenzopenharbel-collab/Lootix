"use client";

import { useEffect, useState } from "react";

type Item = { name?: string; images?: { icon?: string; featured?: string; smallIcon?: string } };
type Offer = {
  offerId?: string;
  finalPrice?: number;
  regularPrice?: number;
  bundle?: { name?: string; image?: string };
  items?: Item[];
  newDisplayAsset?: { materialInstances?: Array<{ images?: { OfferImage?: string } }> };
};

const discounted = (offer: Offer) => typeof offer.regularPrice === "number" && typeof offer.finalPrice === "number" && offer.regularPrice > offer.finalPrice;

export default function DailyDrop() {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/shop")
      .then(async response => {
        if (!response.ok) throw new Error("shop");
        const payload = await response.json();
        const data = payload?.data;
        let entries: Offer[] = [];
        if (Array.isArray(data?.entries)) entries = data.entries;
        else if (data && typeof data === "object") entries = Object.values(data).flatMap((section: any) => Array.isArray(section?.entries) ? section.entries : []);
        // Give discounted offers and bundles priority instead of showing arbitrary first entries.
        const featured = [...entries].sort((a, b) => {
          const score = (offer: Offer) => (discounted(offer) ? 4 : 0) + (offer.bundle?.name ? 2 : 0) + ((offer.items?.length || 0) > 1 ? 1 : 0);
          return score(b) - score(a);
        });
        if (active) setOffers(featured.slice(0, 3));
      })
      .catch(() => { if (active) setFailed(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return <section className="daily-drop-section">
    <div className="daily-drop-heading">
      <div><div className="eyebrow"><span className="pulse"/> LOOTIX DAILY DROP</div><h2>O QUE TEM <span>NA ILHA HOJE?</span></h2><p>Ofertas em destaque na rotação atual. Descubra conjuntos e possíveis descontos.</p></div>
      <a href="/loja" className="daily-drop-all">VER LOJA COMPLETA ↗</a>
    </div>
    {loading ? <div className="daily-drop-state">CARREGANDO A ROTAÇÃO ATUAL...</div> : failed || offers.length === 0 ? <div className="daily-drop-state">A loja não respondeu agora. Você pode consultar a página completa da loja.</div> :
      <div className="daily-drop-grid">{offers.map((offer, index) => {
        const item = offer.items?.[0];
        const title = offer.bundle?.name || item?.name || "Oferta Fortnite";
        const image = offer.bundle?.image || item?.images?.featured || item?.images?.icon || item?.images?.smallIcon || offer.newDisplayAsset?.materialInstances?.[0]?.images?.OfferImage;
        return <a href="/loja" className="daily-drop-card" key={offer.offerId || title + index}>
          <div className="daily-drop-art">{image ? <img src={image} alt={title} loading="lazy"/> : <span>🎮</span>}<span className="daily-drop-index">{discounted(offer) ? "OFERTA EM DESTAQUE" : offer.bundle?.name ? "CONJUNTO" : `DROP 0${index+1}`}</span></div>
          <div className="daily-drop-card-copy"><b>{title}</b><span>{typeof offer.finalPrice === "number" ? "🪙 " + offer.finalPrice.toLocaleString("pt-BR") + " V-BUCKS" : "VER OFERTA"}</span></div>
        </a>;
      })}</div>}
    <div className="daily-drop-bottom"><span>✦ SUA PRÓXIMA DESCOBERTA COMEÇA AQUI</span><a href="/cosmeticos">EXPLORAR CATÁLOGO DE COSMÉTICOS →</a></div>
  </section>;
}
