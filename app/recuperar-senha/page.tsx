"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

export default function RecoverPasswordPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"request" | "update">("request");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active && data.session) setMode("update");
    });
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (active && (event === "PASSWORD_RECOVERY" || session)) setMode("update");
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setSuccess(false);
    try {
      if (!isSupabaseConfigured) {
        throw new Error("A recuperação de senha ainda não está disponível. A autenticação ainda não foi configurada neste ambiente.");
      }
      if (mode === "request") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/recuperar-senha`,
        });
        if (error) throw error;
        setSuccess(true);
        setMessage("Se existir uma conta com esse e-mail, enviaremos um link para redefinir sua senha. Confira também o spam.");
      } else {
        if (password.length < 8) throw new Error("A nova senha precisa ter pelo menos 8 caracteres.");
        if (password !== confirmation) throw new Error("As senhas não coincidem.");
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        setSuccess(true);
        setMessage("Senha atualizada com sucesso! Você já pode continuar usando sua conta.");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível concluir. Solicite um novo link e tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="account-page">
    <header className="catalog-nav">
      <a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a>
      <a className="back-link" href="/conta">← VOLTAR PARA ENTRAR</a>
    </header>
    <section className="account-card">
      <div className="eyebrow">SEGURANÇA DA SUA CONTA</div>
      <h1>{mode === "request" ? "RECUPERE SUA" : "NOVA"}<br/><span>SENHA.</span></h1>
      <p>{mode === "request" ? "Informe o e-mail cadastrado e enviaremos um link seguro para redefinir sua senha." : "Crie uma nova senha para voltar à sua conta LOOTIX."}</p>
      {!isSupabaseConfigured && <div className="account-message" role="status">A recuperação de senha estará disponível quando a conexão de autenticação for configurada.</div>}
      <form onSubmit={submit}>
        {mode === "request" ? (
          <label>E-MAIL CADASTRADO<input type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" placeholder="voce@email.com"/></label>
        ) : (
          <>
            <label>NOVA SENHA<input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={8} autoComplete="new-password" placeholder="Pelo menos 8 caracteres"/></label>
            <label>CONFIRME A NOVA SENHA<input type="password" value={confirmation} onChange={e => setConfirmation(e.target.value)} required minLength={8} autoComplete="new-password" placeholder="Digite novamente"/></label>
          </>
        )}
        <button className="account-submit" type="submit" disabled={busy || success}>{busy ? "AGUARDE..." : mode === "request" ? "ENVIAR LINK DE RECUPERAÇÃO →" : "ATUALIZAR SENHA →"}</button>
      </form>
      {message && <div className="account-message" role="status">{message}</div>}
      {success && <button className="account-submit" type="button" onClick={() => router.push(mode === "update" ? "/conta" : "/conta")}>VOLTAR PARA ENTRAR →</button>}
      <small>Nunca compartilhe o link de recuperação com outras pessoas. Se não solicitou a redefinição, ignore o e-mail.</small>
    </section>
  </main>;
}
