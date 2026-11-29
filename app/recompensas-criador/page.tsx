"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Reward={id:string;mission_key:string;reward_kind:"EMBLEMA"|"TÍTULO";reward_id:string;week_start:string;claimed_at:string};
type Equipped={reward_kind:string;reward_id:string};
const catalog:Record<string,{name:string;description:string;icon:string;rarity:string}>={
 creator_in_action:{name:"Criador em Ação",description:"Publicou três combos em uma semana.",icon:"🧩",rarity:"RARO"},
 community_inspiration:{name:"Inspiração",description:"Recebeu dez curtidas nos combos em uma semana.",icon:"✨",rarity:"ÉPICO"},
 rising_creator:{name:"Em Ascensão",description:"Conquistou três novos seguidores em uma semana.",icon:"🚀",rarity:"RARO"},
 creator_active:{name:"Criador Ativo",description:"Manteve sua criatividade em movimento.",icon:"🎨",rarity:"COMUM"}
};
export default function CreatorRewardsPage(){
 const router=useRouter();
 const [rewards,setRewards]=useState<Reward[]>([]);
 const [equipped,setEquipped]=useState<Equipped[]>([]);
 const [loading,setLoading]=useState(true);
 const [busy,setBusy]=useState("");
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 useEffect(()=>{let active=true;async function load(){const {data:{user}}=await supabase.auth.getUser();if(!user){router.replace("/conta");return;}const [{data:r,error:re},{data:e,error:ee}]=await Promise.all([
  supabase.from("user_creator_rewards").select("id,mission_key,reward_kind,reward_id,week_start,claimed_at").eq("user_id",user.id).order("claimed_at",{ascending:false}),
  supabase.from("user_equipped_rewards").select("reward_kind,reward_id").eq("user_id",user.id)
 ]);if(!active)return;if(re||ee)setError("Não foi possível carregar todo o inventário.");setRewards((r||[]) as Reward[]);setEquipped((e||[]) as Equipped[]);setLoading(false);}load();return()=>{active=false};},[router]);
 async function equip(reward:Reward){setBusy(reward.reward_id);setError("");setNotice("");const {data,error:e}=await supabase.rpc("equip_creator_reward",{p_reward_kind:reward.reward_kind,p_reward_id:reward.reward_id});if(e||data!==true){setError(e?.message==="reward not owned"?"Essa recompensa não está no seu inventário.":"Não foi possível equipar a recompensa.");}else{setEquipped(rows=>[...rows.filter(x=>x.reward_kind!==reward.reward_kind),{reward_kind:reward.reward_kind,reward_id:reward.reward_id}]);setNotice(catalog[reward.reward_id]?.name+" equipado no seu perfil!");}setBusy("");}
 if(loading)return <main className="profile-page"><div className="catalog-state">CARREGANDO CREATOR REWARDS...</div></main>;
 return <main className="profile-page creator-rewards-page">
  <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/missoes-criador">MISSÕES</a><a href="/discover">CREATOR PROFILE</a><a href="/perfil">MEU PERFIL</a></div></header>
  <section className="creator-rewards-hero"><div className="eyebrow">LOOTIX CREATOR NETWORK / SEU INVENTÁRIO</div><h1>CREATOR <span>REWARDS.</span></h1><p>Suas conquistas criativas ficam guardadas aqui. Equipe um emblema e um título para destacar sua jornada no perfil.</p><div className="creator-rewards-count"><b>{rewards.length}</b><span>RECOMPENSAS RESGATADAS</span></div></section>
  {error&&<div className="social-alert">{error}</div>}{notice&&<div className="social-notice">{notice}</div>}
  <section className="creator-rewards-section"><div className="creator-missions-heading"><div><div className="eyebrow">CONQUISTAS DESBLOQUEADAS</div><h2>SEU <span>INVENTÁRIO.</span></h2></div><a href="/missoes-criador">VER MISSÕES ↗</a></div>
  {rewards.length?<div className="creator-rewards-grid">{rewards.map(r=>{const item=catalog[r.reward_id]||{name:r.reward_id,description:"Recompensa comunitária LOOTIX.",icon:"✦",rarity:"ESPECIAL"};const active=equipped.some(x=>x.reward_kind===r.reward_kind&&x.reward_id===r.reward_id);return <article className={"creator-reward-card "+(active?"equipped":"")} key={r.id}><div className="creator-reward-art"><span>{item.icon}</span><small>{item.rarity}</small></div><div className="creator-reward-info"><span>{r.reward_kind}</span><h3>{item.name}</h3><p>{item.description}</p><small>RESGATADO EM {new Date(r.claimed_at).toLocaleDateString("pt-BR")}</small><button disabled={active||busy===r.reward_id} onClick={()=>equip(r)}>{active?"✓ EQUIPADO":busy===r.reward_id?"EQUIPANDO...":"EQUIPAR NO PERFIL"}</button></div></article>})}</div>:<div className="creator-rewards-empty"><span>🎁</span><h3>SEU INVENTÁRIO ESTÁ ESPERANDO.</h3><p>Complete missões semanais e resgate seus primeiros emblemas e títulos.</p><a href="/missoes-criador">EXPLORAR MISSÕES ↗</a></div>}</section>
  <section className="creator-rewards-slots"><div><b>EMBLEMA EQUIPADO</b><span>{equipped.find(x=>x.reward_kind==="EMBLEMA")?catalog[equipped.find(x=>x.reward_kind==="EMBLEMA")!.reward_id]?.name||"Emblema": "Nenhum"}</span></div><div><b>TÍTULO EQUIPADO</b><span>{equipped.find(x=>x.reward_kind==="TÍTULO")?catalog[equipped.find(x=>x.reward_kind==="TÍTULO")!.reward_id]?.name||"Título": "Nenhum"}</span></div></section>
  <footer className="catalog-footer">LOOTIX CREATOR REWARDS • Emblemas e títulos comunitários, sem vínculo com itens oficiais do Fortnite.</footer>
 </main>;
}
