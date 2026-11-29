"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Cosmetic={id:string;name:string;type?:{value?:string;displayValue?:string};rarity?:{value?:string;displayValue?:string};images?:{icon?:string;smallIcon?:string;featured?:string};set?:{name?:string;partOf?:string}};
type Slot={id:string;label:string;type:string;icon:string};
type Build={id:string;name:string;createdAt:string;items:Record<string,Cosmetic|null>};
const slots:Slot[]=[
 {id:"outfit",label:"SKIN",type:"outfit",icon:"🧍"},
 {id:"backpack",label:"ACESSÓRIO",type:"backpack",icon:"🎒"},
 {id:"pickaxe",label:"PICARETA",type:"pickaxe",icon:"⛏️"},
 {id:"glider",label:"ASA-DELTA",type:"glider",icon:"🪂"},
 {id:"emote",label:"EMOTE",type:"emote",icon:"🕺"},
 {id:"wrap",label:"ENVELOPAMENTO",type:"wrap",icon:"🎯"}
];
const imageOf=(item:Cosmetic)=>item.images?.featured||item.images?.icon||item.images?.smallIcon||"";
const emptyItems=()=>Object.fromEntries(slots.map(slot=>[slot.id,null])) as Record<string,Cosmetic|null>;
const rarityLabel=(item:Cosmetic)=>item.rarity?.displayValue||item.rarity?.value||"COSMÉTICO";

export default function SkinLabPage(){
 const router=useRouter();
 const [userId,setUserId]=useState("");
 const [catalog,setCatalog]=useState<Cosmetic[]>([]);
 const [selected,setSelected]=useState<Record<string,Cosmetic|null>>(emptyItems);
 const [activeSlot,setActiveSlot]=useState("outfit");
 const [query,setQuery]=useState("");
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 const [buildName,setBuildName]=useState("Meu combo LOOTIX");
 const [savedBuilds,setSavedBuilds]=useState<Build[]>([]);
 const [notice,setNotice]=useState("");
 const [showSaved,setShowSaved]=useState(false);
 const [sharedMode,setSharedMode]=useState(false);

 useEffect(()=>{
  let active=true;
  supabase.auth.getUser().then(({data})=>{if(active&&data.user)setUserId(data.user.id);});
  fetch("/api/cosmetics").then(async response=>{if(!response.ok)throw new Error("Catálogo temporariamente indisponível.");return response.json();}).then(payload=>{
   if(!active)return;
   setCatalog(Array.isArray(payload?.data)?payload.data:[]);
  }).catch(err=>{if(active)setError(err instanceof Error?err.message:"Não foi possível carregar os cosméticos.");}).finally(()=>{if(active)setLoading(false);});
  try{
   const raw=localStorage.getItem("lootix-skin-lab-builds");
   if(raw){const parsed=JSON.parse(raw);if(Array.isArray(parsed))setSavedBuilds(parsed);}
   const params=new URLSearchParams(window.location.search);
   const combo=params.get("combo");
   if(combo){const data=JSON.parse(decodeURIComponent(escape(atob(combo))));if(data&&typeof data==="object"){const next=emptyItems();for(const slot of slots){const item=data[slot.id];if(item&&typeof item.id==="string"&&typeof item.name==="string")next[slot.id]=item;}setSelected(next);setBuildName(typeof data.name==="string"?data.name:"Combo compartilhado");setSharedMode(true);}}
  }catch{}
  return()=>{active=false;};
 },[]);

 const available=useMemo(()=>catalog.filter(item=>item.type?.value===activeSlot&&item.name.toLocaleLowerCase("pt-BR").includes(query.trim().toLocaleLowerCase("pt-BR"))).slice(0,180),[catalog,activeSlot,query]);
 const selectedCount=slots.filter(slot=>selected[slot.id]).length;
 const choose=(item:Cosmetic)=>{setSelected(current=>({...current,[activeSlot]:item}));setNotice("");};
 const remove=(slotId:string)=>setSelected(current=>({...current,[slotId]:null}));
 const saveBuild=()=>{
  if(!selectedCount){setNotice("Escolha pelo menos um cosmético antes de salvar.");return;}
  const build:Build={id:Date.now().toString(36),name:buildName.trim()||"Meu combo LOOTIX",createdAt:new Date().toISOString(),items:selected};
  const next=[build,...savedBuilds].slice(0,30);setSavedBuilds(next);localStorage.setItem("lootix-skin-lab-builds",JSON.stringify(next));setNotice("COMBO SALVO NESTE DISPOSITIVO!");setShowSaved(true);
 };
 const publishCombo=async()=>{
  if(!selectedCount){setNotice("Escolha pelo menos um cosmético antes de publicar.");return;}
  if(!userId){router.push("/conta");return;}
  const combo={name:buildName.trim()||"Combo LOOTIX",items:Object.fromEntries(slots.filter(slot=>selected[slot.id]).map(slot=>[slot.id,selected[slot.id]!.id]))};
  setNotice("PUBLICANDO NA COMUNIDADE...");
  const {error:e}=await supabase.from("social_posts").insert({user_id:userId,body:"〔LOOTIX COMBO〕 "+JSON.stringify(combo)});
  if(e){setNotice("Não foi possível publicar. Tente novamente.");return;}
  setNotice("COMBO PUBLICADO! ELE JÁ ESTÁ NA COMBO COMMUNITY.");
 };
 const shareBuild=async()=>{
  if(!selectedCount){setNotice("Monte um combo antes de compartilhar.");return;}
  const payload={name:buildName.trim()||"Combo LOOTIX",...selected};
  const encoded=btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
  const url=window.location.origin+"/skin-lab?combo="+encodeURIComponent(encoded);
  try{if(navigator.share){await navigator.share({title:"Meu combo LOOTIX",text:"Olha o combo que montei no LOOTIX SKIN LAB!",url});}else{await navigator.clipboard.writeText(url);setNotice("LINK DO COMBO COPIADO!");}}catch(err){if(err instanceof Error&&err.name!=="AbortError"){try{await navigator.clipboard.writeText(url);setNotice("LINK DO COMBO COPIADO!");}catch{setNotice("Não foi possível compartilhar automaticamente.");}}}
 };
 const loadBuild=(build:Build)=>{setSelected({...emptyItems(),...build.items});setBuildName(build.name);setShowSaved(false);setNotice("COMBO CARREGADO!");};
 const deleteBuild=(id:string)=>{const next=savedBuilds.filter(build=>build.id!==id);setSavedBuilds(next);localStorage.setItem("lootix-skin-lab-builds",JSON.stringify(next));};
 const clearBuild=()=>{setSelected(emptyItems());setNotice("BANCADA LIMPA. MONTE UM NOVO COMBO!");setSharedMode(false);};

 return <main className="catalog-page skin-lab-page">
  <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/cosmeticos">CATÁLOGO</a><a href="/combo-community">COMBO COMMUNITY</a><a href="/minha-colecao">MINHA COLEÇÃO</a><a href="/perfil">MEU PERFIL</a></div></header>
  <section className="skin-lab-hero"><div className="eyebrow">LOOTIX CREATIVE TOOLS / 001</div><div className="skin-lab-kicker">✦ CUSTOMIZE · COMBINE · COMPARTILHE</div><h1>SKIN <span>LAB.</span></h1><p>Crie combinações com seus cosméticos favoritos e mostre seu estilo para toda a comunidade.</p><div className="skin-lab-hero-stats"><span><b>06</b> SLOTS DE COMBO</span><span><b>∞</b> POSSIBILIDADES</span><span><b>{catalog.length.toLocaleString("pt-BR")}</b> ITENS NO CATÁLOGO</span></div></section>
  {sharedMode&&<div className="skin-lab-shared-banner">✦ VOCÊ ESTÁ VISUALIZANDO UM COMBO COMPARTILHADO. PERSONALIZE E SALVE SUA PRÓPRIA VERSÃO.</div>}
  <div className="skin-lab-workspace">
   <section className="skin-lab-builder">
    <div className="skin-lab-section-head"><div><div className="eyebrow">SUA BANCADA</div><h2>MONTE SEU <span>COMBO.</span></h2></div><span className="skin-lab-counter">{selectedCount}/6</span></div>
    <div className="skin-lab-preview-grid">{slots.map(slot=>{const item=selected[slot.id];return <div key={slot.id} className={"skin-lab-slot-wrap "+(activeSlot===slot.id?"active ":"")+(item?"filled":"")}><button type="button" className="skin-lab-slot" onClick={()=>{setActiveSlot(slot.id);setQuery("");}}><span className="skin-lab-slot-label">{slot.icon} {slot.label}</span><div className="skin-lab-slot-art">{item&&imageOf(item)?<img src={imageOf(item)} alt={item.name}/>:<b>{item?"✦":"+"}</b>}</div><strong>{item?.name||"ESCOLHER ITEM"}</strong>{item&&<small>{rarityLabel(item)}</small>}</button>{item&&<button type="button" className="skin-lab-remove-slot" onClick={()=>remove(slot.id)}>REMOVER ×</button>}</div>})}</div>
    <div className="skin-lab-build-controls"><label>NOME DA COMBINAÇÃO<input value={buildName} onChange={e=>setBuildName(e.target.value.slice(0,45))} maxLength={45} placeholder="Ex.: Guerreiro da Tempestade"/></label><div className="skin-lab-action-row"><button type="button" onClick={saveBuild}>SALVAR COMBO</button><button type="button" onClick={shareBuild}>COMPARTILHAR ↗</button><button type="button" onClick={publishCombo}>PUBLICAR NA COMUNIDADE ✦</button><button type="button" className="skin-lab-clear" onClick={clearBuild}>LIMPAR</button></div>{notice&&<p className="skin-lab-notice" role="status">{notice}</p>}</div>
   </section>
   <section className="skin-lab-catalog"><div className="eyebrow">SELECIONE SEUS ITENS</div><h2>CATÁLOGO <span>DE COMBOS.</span></h2><div className="skin-lab-slot-tabs">{slots.map(slot=><button type="button" key={slot.id} className={activeSlot===slot.id?"active":""} onClick={()=>{setActiveSlot(slot.id);setQuery("");}}>{slot.icon} {slot.label}</button>)}</div><input className="skin-lab-search" value={query} onChange={e=>setQuery(e.target.value)} placeholder={"Buscar "+slots.find(slot=>slot.id===activeSlot)?.label.toLowerCase()+"..."}/>
    {loading&&<div className="catalog-state">CARREGANDO CATÁLOGO...</div>}{error&&<div className="catalog-state">{error}</div>}{!loading&&!error&&available.length===0&&<div className="catalog-state">NENHUM ITEM ENCONTRADO NESTA CATEGORIA.</div>}
    <div className="skin-lab-item-grid">{available.map(item=><button type="button" key={item.id} className={"skin-lab-item "+(selected[activeSlot]?.id===item.id?"chosen":"")} onClick={()=>choose(item)} title={item.name}><div>{imageOf(item)?<img src={imageOf(item)} alt="" loading="lazy"/>:<span>🎮</span>}</div><strong>{item.name}</strong><small>{rarityLabel(item)}</small>{selected[activeSlot]?.id===item.id&&<b>SELECIONADO ✓</b>}</button>)}</div>
    {!loading&&available.length>0&&<p className="skin-lab-result-note">MOSTRANDO {available.length} ITENS · USE A BUSCA PARA ENCONTRAR OUTROS COSMÉTICOS</p>}
   </section>
  </div>
  <section className="skin-lab-saved"><div className="skin-lab-section-head"><div><div className="eyebrow">SUA GARAGEM CRIATIVA</div><h2>COMBOS <span>SALVOS.</span></h2></div><button type="button" onClick={()=>setShowSaved(value=>!value)}>{showSaved?"FECHAR":"VER COMBOS"} ({savedBuilds.length})</button></div>{showSaved&&<div className="skin-lab-saved-grid">{savedBuilds.length?savedBuilds.map(build=><article key={build.id} className="skin-lab-saved-card"><strong>{build.name}</strong><div>{slots.slice(0,4).map(slot=>{const item=build.items?.[slot.id];return <span key={slot.id}>{item&&imageOf(item)?<img src={imageOf(item)} alt=""/>:"·"}</span>})}</div><small>{new Date(build.createdAt).toLocaleDateString("pt-BR")}</small><footer><button type="button" onClick={()=>loadBuild(build)}>ABRIR</button><button type="button" onClick={()=>deleteBuild(build.id)}>EXCLUIR</button></footer></article>):<p className="catalog-state">Você ainda não salvou combinações neste dispositivo.</p>}</div>}</section>
  <footer className="catalog-footer">LOOTIX SKIN LAB · Ferramenta comunitária independente. Fortnite e seus cosméticos pertencem aos respectivos titulares. Não afiliado à Epic Games.</footer>
 </main>;
}
