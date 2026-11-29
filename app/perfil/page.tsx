"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Profile = { user_id: string; username: string; display_name: string; bio: string; is_public: boolean };

export default function ProfileSettingsPage() {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [busy, setBusy] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.replace("/conta"); return; }
      if (!active) return;
      setUserId(user.id);
      setEmail(user.email || "");
      const { data, error } = await supabase.from("user_profiles").select("*").eq("user_id", user.id).maybeSingle();
      if (!active) return;
      if (data) {
        const profile = data as Profile;
        setUsername(profile.username);
        setDisplayName(profile.display_name || "");
        setBio(profile.bio || "");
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
    <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/minha-colecao">MINHA COLEÇÃO</a><a href="/cosmeticos">CATÁLOGO</a></div></header>
    <section className="profile-settings">
      <div className="eyebrow">IDENTIDADE DO JOGADOR</div>
      <h1>SEU PERFIL<br/><span>LOOTIX.</span></h1>
      <p>Crie seu nome de jogador e escolha se quer compartilhar sua coleção com a comunidade.</p>
      <form onSubmit={save}>
        <label>NOME DE USUÁRIO <small>Será usado no link público do seu perfil.</small><div className="username-input"><span>@</span><input value={username} onChange={e => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0,20))} minLength={3} maxLength={20} pattern="[a-z0-9_]{3,20}" required placeholder="seunome"/></div></label>
        <label>NOME DE EXIBIÇÃO<input value={displayName} onChange={e => setDisplayName(e.target.value.slice(0,40))} maxLength={40} placeholder="Como quer aparecer"/></label>
        <label>BIO <small>Conte um pouco sobre você (até 160 caracteres).</small><textarea value={bio} onChange={e => setBio(e.target.value.slice(0,160))} maxLength={160} rows={3} placeholder="Meu objetivo é completar a coleção..."/></label>
        <label className="public-toggle"><input type="checkbox" checked={isPublic} onChange={e => setIsPublic(e.target.checked)}/><span><b>PERFIL PÚBLICO</b><small>Quando ativado, qualquer pessoa com seu link poderá ver seu perfil e os itens da sua coleção.</small></span></label>
        <button className="account-submit" type="submit" disabled={saving}>{saving ? "SALVANDO..." : "SALVAR PERFIL →"}</button>
      </form>
      {message && <div className="account-message" role="status">{message}</div>}
      {saved && isPublic && <div className="share-profile"><div><small>SEU LINK COMPARTILHÁVEL</small><strong>lootix-lp-9960.vercel.app/jogador/{username}</strong></div><button type="button" onClick={copyLink}>COPIAR LINK ↗</button></div>}
      {saved && !isPublic && <p className="profile-private-note">Seu perfil está privado. Ative a opção acima para gerar um link compartilhável.</p>}
      <small className="profile-email">Conta conectada: {email}</small>
    </section>
  </main>;
}
