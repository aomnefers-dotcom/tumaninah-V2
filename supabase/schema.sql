-- مجتمع طمأنينة — الجداول وقواعد الحماية (تُلصق مرة واحدة في SQL Editor)
-- آمن لإعادة التشغيل: لا يحذف بيانات.

create extension if not exists pgcrypto;

-- ───────── الملفات الشخصية ─────────
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name text not null check (char_length(display_name) between 1 and 40),
  bio text not null default '' check (char_length(bio) <= 120),
  is_mod boolean not null default false,
  created_at timestamptz not null default now()
);
-- الجنس سرّي: لا يقرأه إلا صاحبه، ويستعمله السيرفر فقط لمنع المراسلة بين الجنسين
create table if not exists public.private_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  gender text not null check (gender in ('m','f'))
);

create table if not exists public.posts (
  id bigint generated always as identity primary key,
  author uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  hadith_source text check (char_length(hadith_source) <= 80),
  created_at timestamptz not null default now()
);
create index if not exists posts_created on public.posts(created_at desc);
create index if not exists posts_author on public.posts(author, created_at desc);

create table if not exists public.stories (
  id bigint generated always as identity primary key,
  author uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 160),
  bg smallint not null default 0 check (bg between 0 and 7),
  created_at timestamptz not null default now()
);
create index if not exists stories_created on public.stories(created_at desc);

create table if not exists public.likes (
  post_id bigint not null references public.posts(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  primary key (post_id, user_id)
);
create table if not exists public.comments (
  id bigint generated always as identity primary key,
  post_id bigint not null references public.posts(id) on delete cascade,
  author uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 300),
  created_at timestamptz not null default now()
);
create index if not exists comments_post on public.comments(post_id, created_at);
create table if not exists public.follows (
  follower uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  followee uuid not null references public.profiles(id) on delete cascade,
  primary key (follower, followee),
  check (follower <> followee)
);
create table if not exists public.blocks (
  blocker uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  blocked uuid not null references public.profiles(id) on delete cascade,
  primary key (blocker, blocked),
  check (blocker <> blocked)
);
create table if not exists public.messages (
  id bigint generated always as identity primary key,
  sender uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  recipient uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now(),
  check (sender <> recipient)
);
create index if not exists messages_pair on public.messages(sender, recipient, created_at desc);
create index if not exists messages_rcpt on public.messages(recipient, created_at desc);
create table if not exists public.reports (
  id bigint generated always as identity primary key,
  reporter uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('post','comment','story','user')),
  target_id text not null,
  reason text not null check (char_length(reason) <= 60),
  created_at timestamptz not null default now()
);

-- ───────── دوال مساعدة ─────────
create or replace function public.is_mod() returns boolean
language sql stable security definer set search_path = public as
$$ select coalesce((select is_mod from public.profiles where id = auth.uid()), false) $$;

create or replace function public.is_blocked_pair(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.blocks where (blocker = a and blocked = b) or (blocker = b and blocked = a)) $$;

create or replace function public.same_gender(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select (select gender from public.private_profiles where id = a) = (select gender from public.private_profiles where id = b) $$;

-- هل أستطيع مراسلة هذا الشخص؟ (نفس الجنس وبلا حظر)
create or replace function public.can_message(other uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select auth.uid() is not null and other <> auth.uid() and public.same_gender(auth.uid(), other) and not public.is_blocked_pair(auth.uid(), other) $$;

create or replace function public.username_free(n text) returns boolean
language sql stable security definer set search_path = public as
$$ select not exists (select 1 from public.profiles where username = lower(n)) $$;
grant execute on function public.username_free(text) to anon, authenticated;
grant execute on function public.can_message(uuid) to authenticated;

create or replace function public.delete_me() returns void
language sql security definer set search_path = public, auth as
$$ delete from auth.users where id = auth.uid() $$;
grant execute on function public.delete_me() to authenticated;

-- إنشاء الملف الشخصي تلقائياً عند التسجيل
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, username, display_name)
    values (new.id, lower(new.raw_user_meta_data->>'username'), left(coalesce(new.raw_user_meta_data->>'display_name', new.raw_user_meta_data->>'username'), 40));
  insert into public.private_profiles(id, gender)
    values (new.id, new.raw_user_meta_data->>'gender');
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ───────── منع الروابط وتحديد معدّل النشر ─────────
create or replace function public.guard_text() returns trigger
language plpgsql set search_path = public as $$
declare n int;
begin
  if new.body ~* '(https?://|www\.|\.(com|net|org|io|me|ly)(/|\s|$))' then
    raise exception 'الروابط غير مسموحة';
  end if;
  if tg_table_name = 'posts' then
    select count(*) into n from public.posts where author = new.author and created_at > now() - interval '1 hour';
    if n >= 10 then raise exception 'تمهّل: عشرة منشورات في الساعة كحدّ أقصى'; end if;
  elsif tg_table_name = 'comments' then
    select count(*) into n from public.comments where author = new.author and created_at > now() - interval '10 minutes';
    if n >= 20 then raise exception 'تمهّل قليلاً'; end if;
  elsif tg_table_name = 'stories' then
    select count(*) into n from public.stories where author = new.author and created_at > now() - interval '1 day';
    if n >= 10 then raise exception 'عشر قصص في اليوم كحدّ أقصى'; end if;
  elsif tg_table_name = 'messages' then
    select count(*) into n from public.messages where sender = new.sender and created_at > now() - interval '1 minute';
    if n >= 30 then raise exception 'تمهّل قليلاً'; end if;
  end if;
  return new;
end $$;
drop trigger if exists g_posts on public.posts;
create trigger g_posts before insert on public.posts for each row execute function public.guard_text();
drop trigger if exists g_comments on public.comments;
create trigger g_comments before insert on public.comments for each row execute function public.guard_text();
drop trigger if exists g_stories on public.stories;
create trigger g_stories before insert on public.stories for each row execute function public.guard_text();
drop trigger if exists g_messages on public.messages;
create trigger g_messages before insert on public.messages for each row execute function public.guard_text();

-- ───────── الصلاحيات وقواعد الأمان (RLS) ─────────
alter table public.profiles enable row level security;
alter table public.private_profiles enable row level security;
alter table public.posts enable row level security;
alter table public.stories enable row level security;
alter table public.likes enable row level security;
alter table public.comments enable row level security;
alter table public.follows enable row level security;
alter table public.blocks enable row level security;
alter table public.messages enable row level security;
alter table public.reports enable row level security;

-- المستخدم يعدّل الاسم والنبذة فقط، لا غير (حتى لا يمنح نفسه إشراف)
revoke insert, update, delete on public.profiles from authenticated, anon;
grant update (display_name, bio) on public.profiles to authenticated;
revoke all on public.private_profiles from authenticated, anon;

drop policy if exists p_sel on public.profiles;
create policy p_sel on public.profiles for select to authenticated
  using (not public.is_blocked_pair(auth.uid(), id));
drop policy if exists p_upd on public.profiles;
create policy p_upd on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists pp_sel on public.private_profiles;
-- لا قراءة مباشرة إطلاقاً (الصلاحيات ملغاة أعلاه)

-- المنشورات
drop policy if exists po_sel on public.posts;
create policy po_sel on public.posts for select to authenticated using (not public.is_blocked_pair(auth.uid(), author));
drop policy if exists po_ins on public.posts;
create policy po_ins on public.posts for insert to authenticated with check (author = auth.uid());
drop policy if exists po_del on public.posts;
create policy po_del on public.posts for delete to authenticated using (author = auth.uid() or public.is_mod());

-- القصص: تظهر ٢٤ ساعة فقط
drop policy if exists st_sel on public.stories;
create policy st_sel on public.stories for select to authenticated
  using (created_at > now() - interval '24 hours' and not public.is_blocked_pair(auth.uid(), author));
drop policy if exists st_ins on public.stories;
create policy st_ins on public.stories for insert to authenticated with check (author = auth.uid());
drop policy if exists st_del on public.stories;
create policy st_del on public.stories for delete to authenticated using (author = auth.uid() or public.is_mod());

-- الإعجابات
drop policy if exists li_sel on public.likes;
create policy li_sel on public.likes for select to authenticated using (true);
drop policy if exists li_ins on public.likes;
create policy li_ins on public.likes for insert to authenticated with check (user_id = auth.uid());
drop policy if exists li_del on public.likes;
create policy li_del on public.likes for delete to authenticated using (user_id = auth.uid());

-- التعليقات
drop policy if exists co_sel on public.comments;
create policy co_sel on public.comments for select to authenticated using (not public.is_blocked_pair(auth.uid(), author));
drop policy if exists co_ins on public.comments;
create policy co_ins on public.comments for insert to authenticated with check (author = auth.uid());
drop policy if exists co_del on public.comments;
create policy co_del on public.comments for delete to authenticated using (author = auth.uid() or public.is_mod());

-- المتابعة
drop policy if exists fo_sel on public.follows;
create policy fo_sel on public.follows for select to authenticated using (true);
drop policy if exists fo_ins on public.follows;
create policy fo_ins on public.follows for insert to authenticated with check (follower = auth.uid());
drop policy if exists fo_del on public.follows;
create policy fo_del on public.follows for delete to authenticated using (follower = auth.uid());

-- الحظر (لا يراه إلا صاحبه)
drop policy if exists bl_sel on public.blocks;
create policy bl_sel on public.blocks for select to authenticated using (blocker = auth.uid());
drop policy if exists bl_ins on public.blocks;
create policy bl_ins on public.blocks for insert to authenticated with check (blocker = auth.uid());
drop policy if exists bl_del on public.blocks;
create policy bl_del on public.blocks for delete to authenticated using (blocker = auth.uid());

-- الرسائل: بين نفس الجنس فقط، وبلا حظر، يفرضها السيرفر نفسه
drop policy if exists ms_sel on public.messages;
create policy ms_sel on public.messages for select to authenticated using (sender = auth.uid() or recipient = auth.uid());
drop policy if exists ms_ins on public.messages;
create policy ms_ins on public.messages for insert to authenticated
  with check (sender = auth.uid() and public.same_gender(sender, recipient) and not public.is_blocked_pair(sender, recipient));

-- البلاغات: يرسلها أي مستخدم ولا يقرؤها إلا المشرفون
drop policy if exists re_ins on public.reports;
create policy re_ins on public.reports for insert to authenticated with check (reporter = auth.uid());
drop policy if exists re_sel on public.reports;
create policy re_sel on public.reports for select to authenticated using (public.is_mod());
drop policy if exists re_del on public.reports;
create policy re_del on public.reports for delete to authenticated using (public.is_mod());

-- ───────── لكي تكون أنت المشرف الأول: غيّر الاسم ثم شغّل هذا السطر وحده بعد التسجيل ─────────
-- update public.profiles set is_mod = true where username = 'اسم_مستخدمك';
