-- LOOTIX Creator Rewards
-- Applied to Supabase project mupgjpetjtjwhuthiyob on 2026-11-29.
-- Keep this file as the reviewed SQL source for the creator reward system.

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create table if not exists public.user_creator_rewards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mission_key text not null check (mission_key in ('publish3','likes10','followers3','publish1')),
  reward_kind text not null check (reward_kind in ('EMBLEMA','TÍTULO')),
  reward_id text not null,
  week_start date not null,
  claimed_at timestamptz not null default now(),
  unique (user_id, mission_key, week_start)
);
alter table public.user_creator_rewards enable row level security;
drop policy if exists "Users read own creator rewards" on public.user_creator_rewards;
create policy "Users read own creator rewards" on public.user_creator_rewards
  for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.user_creator_rewards from anon, authenticated;
grant select on public.user_creator_rewards to authenticated;

create or replace function private.claim_creator_mission(p_mission_key text)
returns table(status text, reward_kind text, reward_id text, progress integer, goal integer)
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_week date := (date_trunc('week', timezone('UTC', now())))::date;
  v_progress integer := 0;
  v_goal integer := 0;
  v_kind text;
  v_reward text;
  v_inserted uuid;
begin
  if v_uid is null then raise exception 'authentication required' using errcode = '42501'; end if;
  case p_mission_key
    when 'publish3' then
      v_goal := 3; v_kind := 'EMBLEMA'; v_reward := 'creator_in_action';
      select count(*)::integer into v_progress from public.social_posts
      where user_id=v_uid and body like '〔LOOTIX COMBO〕%' and created_at >= v_week::timestamptz;
    when 'publish1' then
      v_goal := 1; v_kind := 'TÍTULO'; v_reward := 'creator_active';
      select count(*)::integer into v_progress from public.social_posts
      where user_id=v_uid and body like '〔LOOTIX COMBO〕%' and created_at >= v_week::timestamptz;
    when 'likes10' then
      v_goal := 10; v_kind := 'TÍTULO'; v_reward := 'community_inspiration';
      select count(*)::integer into v_progress
      from public.social_post_likes l join public.social_posts p on p.id=l.post_id
      where p.user_id=v_uid and p.body like '〔LOOTIX COMBO〕%' and l.created_at >= v_week::timestamptz;
    when 'followers3' then
      v_goal := 3; v_kind := 'EMBLEMA'; v_reward := 'rising_creator';
      select count(*)::integer into v_progress from public.social_follows
      where following_id=v_uid and status='accepted' and created_at >= v_week::timestamptz;
    else
      raise exception 'invalid mission key' using errcode = '22023';
  end case;
  if v_progress < v_goal then
    return query select 'not_completed'::text, v_kind, v_reward, v_progress, v_goal;
    return;
  end if;
  insert into public.user_creator_rewards(user_id,mission_key,reward_kind,reward_id,week_start)
  values(v_uid,p_mission_key,v_kind,v_reward,v_week)
  on conflict(user_id,mission_key,week_start) do nothing
  returning id into v_inserted;
  if v_inserted is null then
    return query select 'already_claimed'::text, v_kind, v_reward, v_progress, v_goal;
    return;
  end if;
  insert into public.user_notifications(user_id,title,message,kind,href,reference_key)
  values(v_uid,'Recompensa de criador desbloqueada','Você resgatou uma recompensa de missão semanal da LOOTIX.','achievement','/recompensas-criador','creator_reward:'||p_mission_key||':'||v_week::text);
  return query select 'claimed'::text, v_kind, v_reward, v_progress, v_goal;
end;
$$;

create or replace function public.claim_creator_mission(p_mission_key text)
returns table(status text, reward_kind text, reward_id text, progress integer, goal integer)
language sql security invoker set search_path = ''
as $$ select * from private.claim_creator_mission(p_mission_key); $$;
revoke all on function private.claim_creator_mission(text) from public, anon;
grant execute on function private.claim_creator_mission(text) to authenticated;
revoke all on function public.claim_creator_mission(text) from public, anon;
grant execute on function public.claim_creator_mission(text) to authenticated;

create or replace function private.equip_creator_reward(p_reward_kind text,p_reward_id text)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'authentication required' using errcode='42501'; end if;
  if not exists(select 1 from public.user_creator_rewards r where r.user_id=v_uid and r.reward_kind=p_reward_kind and r.reward_id=p_reward_id) then
    raise exception 'reward not owned' using errcode='42501';
  end if;
  insert into public.user_equipped_rewards(user_id,reward_kind,reward_id,updated_at)
  values(v_uid,p_reward_kind,p_reward_id,now())
  on conflict(user_id,reward_kind) do update set reward_id=excluded.reward_id,updated_at=now();
  return true;
end;
$$;
create or replace function public.equip_creator_reward(p_reward_kind text,p_reward_id text)
returns boolean
language sql security invoker set search_path = ''
as $$ select private.equip_creator_reward(p_reward_kind,p_reward_id); $$;
revoke all on function private.equip_creator_reward(text,text) from public, anon;
grant execute on function private.equip_creator_reward(text,text) to authenticated;
revoke all on function public.equip_creator_reward(text,text) from public, anon;
grant execute on function public.equip_creator_reward(text,text) to authenticated;
