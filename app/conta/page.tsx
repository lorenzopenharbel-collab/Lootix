"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function AccountPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      if (mode === "signup") {
        if (password.length < 8) throw new Error("Sua senha precisa ter pelo menos 8 caracteres.");
        const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/minha-colecao` } });
        if (error) throw error;
        if (data.session) router.push("/minha-colecao");
        else setMessage("Conta criada! Confira seu e-mail para confirmar o cadastro e depois entre na LOOTIX.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.push("/minha-colecao");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível concluir. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="account-page">
    <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><a className="back-link" href="/">← VOLTAR AO INÍCIO</a></header>
    <section className="account-card">
      <div className="eyebrow">SUA CONTA LOOTIX</div>
      <h1>{mode === "login" ? "ENTRE NA SUA" : "CRIE SUA"}<br/><span>CONTA.</span></h1>
      <p>Salve seus cosméticos e acompanhe sua coleção em qualquer dispositivo.</p>
      <div className="account-tabs"><button className={mode === "login" ? "active" : ""} onClick={() => {setMode("login");setMessage("");}}>ENTRAR</button><button className={mode === "signup" ? "active" : ""} onClick={() => {setMode("signup");setMessage("");}}>CRIAR CONTA</button></div>
      <form onSubmit={submit}>
        <label>E-MAIL<input type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" placeholder="voce@email.com"/></label>
        <label>SENHA<input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={mode === "signup" ? 8 : 6} autoComplete={mode === "login" ? "current-password" : "new-password"} placeholder={mode === "signup" ? "Mínimo de 8 caracteres" : "Sua senha"}/></label>
        <button className="account-submit" type="submit" disabled={busy}>{busy ? "AGUARDE..." : mode === "login" ? "ENTRAR NA LOOTIX →" : "CRIAR MINHA CONTA →"}</button>
      </form>
      {mode === "login" && <a className="back-link" href="/recuperar-senha">ESQUECEU SUA SENHA?</a>}
      {message && <div className="account-message" role="status">{message}</div>}
      <small>Seus itens são privados e vinculados à sua conta. A LOOTIX não acessa seu inventário da Epic Games.</small>
    </section>
  </main>;
}
