"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Profile = { user_id: string; username: string; display_name: string; bio: string; is_public: boolean; avatar_url?: string | null; profile_theme?: string; banner_style?: string; showcase_cosmetic_ids?: string[] };
type SkinOption = { id: string; name: string; image: string };

export default function ProfileSettingsPage() {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [profileTheme, setProfileTheme] = useState("classic");
  const [bannerStyle, setBannerStyle] = useState("kevin");
  const [showcaseIds, setShowcaseIds] = useState<string[]>([]);
  const [skins, setSkins] = useState<SkinOption[]>([]);
  const [ownedSkins, setOwnedSkins] = useState<SkinOption[]>([]);
  const [skinsLoading, setSkinsLoading] = useState(true);
  const [isPublic, setIsPublic] = useState(false);
  const [busy, setBusy] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/cosmetics").then(response => response.json()).then(payload => {
      if (!active) return;
      const outfits = (Array.isArray(payload?.data) ? payload.data : []).filter((item: any) => item?.type?.value === "outfit").map((item: any) => ({ id: String(item.id), name: String(item.name || "Skin"), image: item.images?.icon || item.images?.smallIcon || item.images?.featured })).filter((item: SkinOption) => !!item.image);
      setSkins(outfits);
    }).catch(() => {}).finally(() => { if (active) setSkinsLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.replace("/conta"); return; }
      if (!active) return;
      setUserId(user.id);
      setEmail(user.email || "");
      const { data: owned } = await supabase.from("user_cosmetics").select("id,name,image_url,type").eq("user_id", user.id).eq("type", "outfit").not("image_url", "is", null).order("added_at", { ascending: false });
      if (!active) return;
      setOwnedSkins((owned || []).map((item: any) => ({ id: item.id, name: item.name, image: item.image_url })));
      const { data, error } = await supabase.from("user_profiles").select("*").eq("user_id", user.id).maybeSingle();
      if (!active) return;
      if (data) {
        const profile = data as Profile;
        setUsername(profile.username);
        setDisplayName(profile.display_name || "");
        setBio(profile.bio || "");
        setAvatarUrl(profile.avatar_url || "");
        setProfileTheme(profile.profile_theme || "classic");
        setBannerStyle(profile.banner_style || "kevin");
        setShowcaseIds(profile.showcase_cosmetic_ids || []);
        setIsPublic(profile.is_public);
        setSaved(true);
      } else {
        const base = (user.email || "jogador").split("@")[0].toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 16);
        setUsername(base.length >= 3 ? base : "jogador_" + user.id.slice(0, 5));
        setDisplayName((user.email || "Jogador").split("@")[0].slice(0, 40));
        if (error) setMessage("Não foi possível carregar o perfil: " + error.message);
      }
      setBusy(false);
    }
    load();
    return () => { active = false; };
  }, [router]);

  async function save(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    const normalized = username.trim().toLowerCase();
    const { error } = await supabase.from("user_profiles").upsert({
      user_id: userId,
      username: normalized,
      display_name: displayName.trim(),
      bio: bio.trim(),
      avatar_url: avatarUrl || null,
      profile_theme: profileTheme,
      banner_style: bannerStyle,
      showcase_cosmetic_ids: showcaseIds.slice(0, 3),
      is_public: isPublic,
      updated_at: new Date().toISOString()
    }, { onConflict: "user_id" });
    if (error) setMessage(error.code === "23505" ? "Esse nome de jogador já está sendo usado. Escolha outro." : error.message);
    else {
      setUsername(normalized);
      setSaved(true);
      setMessage("Perfil salvo com sucesso!");
    }
    setSaving(false);
  }

  async function copyLink() {
    await navigator.clipboard.writeText(window.location.origin + "/jogador/" + username);
    setMessage("Link do perfil copiado!");
  }

  if (busy) return <main className="profile-page"><div className="catalog-state">CARREGANDO PERFIL...</div></main>;

  return <main className="profile-page">
    <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/minha-colecao">MINHA COLEÇÃO</a><a href="/cosmeticos">CATÁLOGO</a><a href="/recompensas">RECOMPENSAS</a></div></header>
    <section className="profile-settings">
      <div className="eyebrow">IDENTIDADE DO JOGADOR</div><div className="profile-reward-shortcut"><span>🏆</span><div><b>INVENTÁRIO DE RECOMPENSAS</b><small>Veja seus emblemas, molduras e títulos desbloqueados.</small></div><a href="/recompensas">ABRIR ↗</a></div>
      <h1>SEU PERFIL<br/><span>LOOTIX.</span></h1>
      <p>Crie seu nome de jogador e escolha se quer compartilhar sua coleção com a comunidade.</p>
      <form onSubmit={save}>
        <div className="avatar-picker"><div className="avatar-picker-heading"><b>FOTO DE PERFIL</b><small>Escolha o rosto de uma skin. A imagem será cortada em formato de avatar.</small></div><div className="avatar-current">{avatarUrl ? <img src={avatarUrl} alt="Prévia do avatar escolhido"/> : <span>🎮</span>}<div><strong>{avatarUrl ? "AVATAR SELECIONADO" : "SEM FOTO DE PERFIL"}</strong><small>Prévia do seu perfil</small></div></div><div className="avatar-skin-grid">{skinsLoading ? <small>Carregando skins do catálogo...</small> : skins.length ? skins.slice(0,120).map(skin => <button type="button" key={skin.id} className={"avatar-skin-option " + (avatarUrl === skin.image ? "selected" : "")} onClick={() => setAvatarUrl(skin.image)} title={skin.name} aria-label={"Usar skin " + skin.name}><img src={skin.image} alt="" loading="lazy"/><span>{skin.name}</span></button>) : <small>Não foi possível carregar as skins agora.</small>}</div>{avatarUrl && <button type="button" className="avatar-clear" onClick={() => setAvatarUrl("")}>REMOVER FOTO</button>}</div>
        <label>NOME DE USUÁRIO <small>Será usado no link público do seu perfil.</small><div className="username-input"><span>@</span><input value={username} onChange={e => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0,20))} minLength={3} maxLength={20} pattern="[a-z0-9_]{3,20}" required placeholder="seunome"/></div></label>
        <label>NOME DE EXIBIÇÃO<input value={displayName} onChange={e => setDisplayName(e.target.value.slice(0,40))} maxLength={40} placeholder="Como quer aparecer"/></label>
        <label>BIO <small>Conte um pouco sobre você (até 160 caracteres).</small><textarea value={bio} onChange={e => setBio(e.target.value.slice(0,160))} maxLength={160} rows={3} placeholder="Meu objetivo é completar a coleção..."/></label>
        <section className="profile-customizer">
          <div className="eyebrow">PERSONALIZAÇÃO AVANÇADA</div><h2>SEU CARTÃO <span>DE JOGADOR.</span></h2>
          <p>Escolha uma identidade visual e destaque até três skins da sua coleção no perfil público.</p>
          <label>TEMA DO CARTÃO<select value={profileTheme} onChange={e => setProfileTheme(e.target.value)}><option value="classic">Clássico LOOTIX</option><option value="ice">Gelo</option><option value="lava">Lava</option><option value="slurp">Slurp</option></select></label>
          <label>BANNER DO PERFIL<select value={bannerStyle} onChange={e => setBannerStyle(e.target.value)}><option value="kevin">Cubo Kevin</option><option value="frozen">Horizonte congelado</option><option value="storm">Tempestade</option><option value="tropical">Paraíso tropical</option></select></label>
          <div className={"profile-card-preview profile-theme-" + profileTheme + " profile-banner-" + bannerStyle}>
            <div className="profile-card-preview-top"><span>LOOTIX PLAYER CARD</span><span>LVL 01</span></div>
            <div className="profile-card-preview-main"><div className="profile-card-preview-avatar">{avatarUrl ? <img src={avatarUrl} alt=""/> : <span>🎮</span>}</div><div className="profile-card-preview-copy"><small>JOGADOR DA COMUNIDADE</small><strong>{displayName.trim() || "SEU NOME"}</strong><span>@{username || "seunome"}</span><p>{bio.trim() || "Sua jornada começa aqui."}</p></div></div>
            <div className="profile-card-preview-footer"><span>⚡ IDENTIDADE LOOTIX</span><span>{showcaseIds.length}/3 SKINS EM DESTAQUE</span></div>
          </div>
          <div className="showcase-picker"><b>VITRINE DE SKINS <small>{showcaseIds.length}/3 selecionadas</small></b><div className="showcase-picker-grid">{ownedSkins.filter(skin => showcaseIds.includes(skin.id)).map(skin => <button type="button" key={skin.id} className="showcase-picked" onClick={() => setShowcaseIds(ids => ids.filter(id => id !== skin.id))}><img src={skin.image} alt=""/><span>× {skin.name}</span></button>)}</div><small>Selecione as skins que já adicionou à sua coleção:</small>{ownedSkins.length === 0 && <small>Adicione skins à sua coleção para poder destacá-las aqui.</small>}<div className="showcase-picker-grid">{ownedSkins.filter(skin => !showcaseIds.includes(skin.id)).map(skin => <button type="button" key={skin.id} className="showcase-option" disabled={showcaseIds.length >= 3} onClick={() => setShowcaseIds(ids => [...ids, skin.id])} title={skin.name}><img src={skin.image} alt=""/><span>{skin.name}</span></button>)}</div></div>
        </section>
        <label className="public-toggle"><input type="checkbox" checked={isPublic} onChange={e => setIsPublic(e.target.checked)}/><span><b>PERFIL PÚBLICO</b><small>Quando ativado, qualquer pessoa com seu link poderá ver seu perfil e os itens da sua coleção.</small></span></label>
        <button className="account-submit" type="submit" disabled={saving}>{saving ? "SALVANDO..." : "SALVAR PERFIL →"}</button>
      </form>
      {message && <div className="account-message" role="status">{message}</div>}
      {saved && isPublic && <div className="share-profile"><div><small>SEU LINK COMPARTILHÁVEL</small><strong>lootix-lp-9960.vercel.app/jogador/{username}</strong></div><button type="button" onClick={copyLink}>COPIAR LINK ↗</button><a href={"/vitrine/"+username}>ABRIR VITRINE ↗</a></div>}
      {saved && !isPublic && <p className="profile-private-note">Seu perfil está privado. Ative a opção acima para gerar um link compartilhável.</p>}
      <small className="profile-email">Conta conectada: {email}</small>
    </section>
  </main>;
}
