"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Profile = { user_id: string; username: string; display_name: string; bio: string; avatar_url: string | null; is_public: boolean };
type Follow = { id: string; follower_id: string; following_id: string; status: "pending" | "accepted" };
type Post = { id: string; user_id: string; body: string; created_at: string };
type Like = { id: string; post_id: string; user_id: string };
type Comment = { id: string; post_id: string; user_id: string; body: string; created_at: string };

export default function SocialPage() {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [follows, setFollows] = useState<Follow[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [likes, setLikes] = useState<Like[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentDrafts, setCommentDrafts] = useState<Record<string,string>>({});
  const [commenting, setCommenting] = useState<string>("");
  const [profileMap, setProfileMap] = useState<Record<string, Profile>>({});
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async (uid?: string) => {
    const currentId = uid || userId;
    if (!currentId) return;
    const [{ data: people, error: peopleError }, { data: relations, error: relationError }, { data: feed, error: feedError }, { data: likeRows, error: likeError }, { data: commentRows, error: commentError }] = await Promise.all([
      supabase.from("user_profiles").select("user_id,username,display_name,bio,avatar_url,is_public").eq("is_public", true).neq("user_id", currentId).order("display_name").limit(60),
      supabase.from("social_follows").select("id,follower_id,following_id,status").or("follower_id.eq." + currentId + ",following_id.eq." + currentId),
      supabase.from("social_posts").select("id,user_id,body,created_at").order("created_at", { ascending: false }).limit(60),
      supabase.from("social_post_likes").select("id,post_id,user_id"),
      supabase.from("social_post_comments").select("id,post_id,user_id,body,created_at").order("created_at", { ascending: true }).limit(250)
    ]);
    if (peopleError || relationError || feedError || likeError || commentError) setError("Não foi possível carregar todas as áreas sociais. Confira se seu perfil está público e tente novamente.");
    const peopleRows = (people || []) as Profile[];
    const relationRows = (relations || []) as Follow[];
    const postRows = (feed || []) as Post[];
    const likeData = (likeRows || []) as Like[];
    const commentData = (commentRows || []) as Comment[];
    setLikes(likeData);
    setComments(commentData);
    setProfiles(peopleRows);
    setFollows(relationRows);
    setPosts(postRows);
    const ids = [...new Set([...peopleRows.map(p => p.user_id), ...postRows.map(p => p.user_id), ...commentData.map(c => c.user_id), ...likeData.map(l => l.user_id), ...relationRows.map(f => f.follower_id), ...relationRows.map(f => f.following_id)])].filter(id => id !== currentId);
    const { data: extra } = ids.length ? await supabase.from("user_profiles").select("user_id,username,display_name,bio,avatar_url,is_public").in("user_id", ids) : { data: [] as Profile[] };
    const map: Record<string, Profile> = {};
    [...peopleRows, ...((extra || []) as Profile[])].forEach(p => { map[p.user_id] = p; });
    setProfileMap(map);
  }, [userId]);

  useEffect(() => {
    let active = true;
    async function init() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.replace("/conta"); return; }
      if (!active) return;
      setUserId(user.id);
      await load(user.id);
      if (active) setLoading(false);
    }
    init();
    return () => { active = false; };
  }, [router, load]);

  const outgoing = follows.filter(f => f.follower_id === userId);
  const incoming = follows.filter(f => f.following_id === userId && f.status === "pending");
  const accepted = outgoing.filter(f => f.status === "accepted");
  const followingIds = new Set(outgoing.map(f => f.following_id));

  async function follow(profile: Profile) {
    setError(""); setNotice("");
    const status = profile.is_public ? "accepted" : "pending";
    const { error: followError } = await supabase.from("social_follows").insert({ follower_id: userId, following_id: profile.user_id, status });
    if (followError) setError(followError.code === "23505" ? "Você já segue ou solicitou seguir este jogador." : "Não foi possível enviar a solicitação.");
    else { setNotice(status === "accepted" ? "Agora você está seguindo @" + profile.username + "!" : "Solicitação enviada para @" + profile.username + "."); await load(); }
  }

  async function unfollow(id: string) {
    const { error: removeError } = await supabase.from("social_follows").delete().eq("id", id);
    if (removeError) setError("Não foi possível remover esta conexão.");
    else await load();
  }

  async function respond(request: Follow, accept: boolean) {
    const { error: responseError } = accept
      ? await supabase.from("social_follows").update({ status: "accepted" }).eq("id", request.id)
      : await supabase.from("social_follows").delete().eq("id", request.id);
    if (responseError) setError("Não foi possível responder à solicitação.");
    else await load();
  }

  async function toggleLike(post: Post) {
    const existing = likes.find(l => l.post_id === post.id && l.user_id === userId);
    const result = existing
      ? await supabase.from("social_post_likes").delete().eq("id", existing.id)
      : await supabase.from("social_post_likes").insert({ post_id: post.id, user_id: userId });
    if (result.error) setError(result.error.code === "23505" ? "Você já curtiu esta publicação." : "Não foi possível registrar sua curtida.");
    else await load();
  }

  async function publishComment(post: Post) {
    const value = (commentDrafts[post.id] || "").trim();
    if (!value) return;
    setCommenting(post.id); setError("");
    const { error: commentError } = await supabase.from("social_post_comments").insert({ post_id: post.id, user_id: userId, body: value });
    if (commentError) setError("Não foi possível publicar o comentário.");
    else { setCommentDrafts(current => ({ ...current, [post.id]: "" })); await load(); }
    setCommenting("");
  }

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!body.trim()) return;
    setPosting(true); setError(""); setNotice("");
    const { error: postError } = await supabase.from("social_posts").insert({ user_id: userId, body: body.trim() });
    if (postError) setError("Não foi possível publicar. Verifique se seu perfil já foi criado.");
    else { setBody(""); setNotice("Publicação compartilhada com a comunidade!"); await load(); }
    setPosting(false);
  }

  const nameOf = (id: string) => profileMap[id]?.display_name || (profileMap[id]?.username ? "@" + profileMap[id].username : "Jogador LOOTIX");
  const handleOf = (id: string) => profileMap[id]?.username || "jogador";
  const avatarOf = (id: string) => profileMap[id]?.avatar_url;
  const dateOf = (value: string) => new Date(value).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

  if (loading) return <main className="profile-page"><div className="catalog-state">CARREGANDO LOOTIX SOCIAL...</div></main>;
  return <main className="profile-page social-page">
    <header className="catalog-nav"><a className="brand" href="/"><span className="brand-mark">L</span> LOOT<span className="brand-accent">IX</span></a><div className="collection-nav"><a href="/ranking">RANKING</a><a href="/mensagens">MENSAGENS</a><a href="/amigos">AMIGOS</a><a href="/notificacoes">NOTIFICAÇÕES</a><a href="/equipes">EQUIPES</a><a href="/perfil">MEU PERFIL</a></div></header>
    <section className="social-hero"><div className="eyebrow">A COMUNIDADE SE ENCONTRA AQUI</div><h1>LOOTIX <span>SOCIAL.</span></h1><p>Encontre jogadores, acompanhe suas publicações e construa sua rede dentro da comunidade.</p><div className="social-stats"><div><b>{profiles.length}</b><span>JOGADORES EM DESTAQUE</span></div><div><b>{accepted.length}</b><span>SEGUINDO</span></div><div><b>{incoming.length}</b><span>SOLICITAÇÕES</span></div></div></section>
    {error && <div className="social-alert" role="alert">{error}</div>}{notice && <div className="social-notice" role="status">{notice}</div>}
    <div className="social-layout">
      <section className="social-main">
        <form className="social-composer" onSubmit={publish}><div className="eyebrow">COMPARTILHE COM A COMUNIDADE</div><textarea value={body} onChange={e => setBody(e.target.value.slice(0,500))} maxLength={500} placeholder="O que está acontecendo na sua ilha? Conte para a comunidade..." required/><div className="social-compose-bottom"><small>{body.length}/500 caracteres</small><button className="account-submit" disabled={posting || !body.trim()}>{posting ? "PUBLICANDO..." : "PUBLICAR ↗"}</button></div></form>
        <div className="social-section-heading"><div><div className="eyebrow">ATIVIDADE RECENTE</div><h2>FEED DA <span>COMUNIDADE.</span></h2></div><button className="social-refresh" onClick={() => load()}>↻ ATUALIZAR</button></div>
        {posts.length ? <div className="social-feed">{posts.map(post => <article className="social-post" key={post.id}><div className="social-post-head"><a className="social-avatar" href={"/jogador/" + handleOf(post.user_id)}>{avatarOf(post.user_id) ? <img src={avatarOf(post.user_id)!} alt=""/> : "🎮"}</a><div><a className="social-author" href={"/jogador/" + handleOf(post.user_id)}>{nameOf(post.user_id)}</a><small>@{handleOf(post.user_id)} · {dateOf(post.created_at)}</small></div></div><p>{post.body.replace(/^〔LOOTIX [^〕]+〕\\s*/, "")}</p><div className="social-post-actions"><button className={likes.some(l => l.post_id === post.id && l.user_id === userId) ? "social-liked" : ""} onClick={() => toggleLike(post)}>♥ {likes.filter(l => l.post_id === post.id).length} CURTIDAS</button><span>▤ {comments.filter(c => c.post_id === post.id).length} COMENTÁRIOS</span>{post.user_id === userId && <button className="social-delete-post" onClick={async () => { const { error: deleteError } = await supabase.from("social_posts").delete().eq("id", post.id); if (deleteError) setError("Não foi possível excluir a publicação."); else await load(); }}>EXCLUIR PUBLICAÇÃO</button>}</div><div className="social-comments">{comments.filter(c => c.post_id === post.id).map(comment => <div className="social-comment" key={comment.id}><b>{nameOf(comment.user_id)}</b><p>{comment.body}</p>{comment.user_id === userId && <button onClick={async () => { const { error: deleteError } = await supabase.from("social_post_comments").delete().eq("id", comment.id); if (deleteError) setError("Não foi possível excluir o comentário."); else await load(); }}>EXCLUIR</button>}</div>)}<form className="social-comment-form" onSubmit={e => { e.preventDefault(); publishComment(post); }}><input value={commentDrafts[post.id] || ""} onChange={e => setCommentDrafts(current => ({ ...current, [post.id]: e.target.value.slice(0,300) }))} maxLength={300} placeholder="Escreva um comentário..." /><button disabled={commenting === post.id || !(commentDrafts[post.id] || "").trim()}>{commenting === post.id ? "..." : "ENVIAR ↗"}</button></form></div></article>)}</div> : <div className="social-empty"><span>✦</span><h3>SEU FEED COMEÇA AQUI.</h3><p>Quando você e outros jogadores publicarem novidades, elas aparecerão nesta área.</p></div>}
      </section>
      <aside className="social-sidebar">
        <section className="social-side-card"><div className="eyebrow">DESCUBRA NOVOS JOGADORES</div><h2>ENCONTRE SUA <span>GALERA.</span></h2>{profiles.length ? profiles.slice(0,12).map(profile => { const relation = outgoing.find(f => f.following_id === profile.user_id); return <div className="social-player" key={profile.user_id}><a className="social-avatar" href={"/jogador/" + profile.username}>{profile.avatar_url ? <img src={profile.avatar_url} alt=""/> : "🎮"}</a><div className="social-player-name"><a href={"/jogador/" + profile.username}>{profile.display_name || profile.username}</a><small>@{profile.username}</small></div>{relation ? <button className="social-following" onClick={() => unfollow(relation.id)}>{relation.status === "pending" ? "PENDENTE" : "SEGUINDO"}</button> : <button className="social-follow" onClick={() => follow(profile)}>＋</button>}</div>}) : <p className="social-muted">Ainda não há outros perfis públicos. Convide seus amigos a criarem seus perfis LOOTIX!</p>}</section>
        {incoming.length > 0 && <section className="social-side-card"><div className="eyebrow">CONEXÕES</div><h2>SOLICITAÇÕES <span>RECEBIDAS.</span></h2>{incoming.map(request => <div className="social-request" key={request.id}><div><b>@{handleOf(request.follower_id)}</b><small>Quer seguir você</small></div><button onClick={() => respond(request,true)}>ACEITAR</button><button className="social-reject" onClick={() => respond(request,false)}>×</button></div>)}</section>}
        <section className="social-side-card social-tip"><span>⚡</span><div><b>DEIXE SEU PERFIL PÚBLICO</b><p>Perfis públicos aparecem na descoberta e podem receber novos seguidores.</p><a href="/perfil">EDITAR MEU PERFIL ↗</a></div></section>
      </aside>
    </div>
    <footer className="catalog-footer">LOOTIX SOCIAL • Conexões e publicações independentes da plataforma.</footer>
  </main>;
}
