-- LOOTIX: indexes recommended by the Supabase database advisor.
-- Review and apply through a controlled migration window.
-- This file is intentionally not executed automatically against production.

create index if not exists social_conversations_user_high_id_idx
  on public.social_conversations (user_high_id);

create index if not exists social_messages_sender_id_idx
  on public.social_messages (sender_id);

create index if not exists social_post_comments_user_id_idx
  on public.social_post_comments (user_id);

create index if not exists social_post_likes_user_id_idx
  on public.social_post_likes (user_id);
