-- Antibarist back room: run once in the Supabase SQL editor (new project, then SQL Editor > New query > paste > Run).
-- Then: Authentication > Sign In / Providers > turn on "Allow anonymous sign-ins".
-- Every visitor gets an anonymous account (no sign-up). The rules below are what keep things safe,
-- because the key in room-config.js is public.
--
-- Hoa moderates in Table Editor: posts > set "hidden" to true (or delete the row).
-- A post reported by 3 different people hides itself. See what was reported: the "reports" table.

-- ---------- posts: chat lines, reviews, bag photos ----------
create table if not exists public.posts (
  id         uuid primary key default gen_random_uuid(),
  kind       text not null check (kind in ('chat', 'review', 'photo')),
  author     uuid not null default auth.uid() references auth.users on delete cascade,
  name       text not null check (char_length(name) between 1 and 12),
  body       text check (char_length(body) <= 600),
  coffee     text check (char_length(coffee) <= 80),      -- 'roaster|coffee|variety', as in data.js
  stars      smallint check (stars between 1 and 5),
  photo      text check (photo ~ '^[0-9a-f-]{36}/[0-9]{13}\.jpg$'),  -- path in the photos bucket
  hidden     boolean not null default false,
  created_at timestamptz not null default now(),
  check (kind <> 'chat'   or (body is not null and char_length(trim(body)) > 0)),
  check (kind <> 'review' or (coffee is not null and stars is not null)),
  check (kind <> 'photo'  or photo is not null)
);
create index if not exists posts_created on public.posts (created_at desc);
-- chat lines that came in from the Telegram group (supabase/functions/telegram). Only the bridge can set it
alter table public.posts add column if not exists via text check (via = 'telegram');
alter table public.posts enable row level security;

drop policy if exists "read visible posts" on public.posts;
create policy "read visible posts" on public.posts for select using (not hidden);
drop policy if exists "post as yourself" on public.posts;
create policy "post as yourself" on public.posts for insert to authenticated
  with check (author = auth.uid() and not hidden and via is null and (photo is null or photo like auth.uid()::text || '/%'));
drop policy if exists "delete your own" on public.posts;
create policy "delete your own" on public.posts for delete to authenticated using (author = auth.uid());

-- ---------- private messages ----------
create table if not exists public.dms (
  id         uuid primary key default gen_random_uuid(),
  author     uuid not null default auth.uid() references auth.users on delete cascade,
  name       text not null check (char_length(name) between 1 and 12),   -- sender's name at the time
  to_id      uuid not null references auth.users on delete cascade,
  to_name    text check (char_length(to_name) <= 12),
  body       text not null check (char_length(trim(body)) between 1 and 600),
  read       boolean not null default false,
  created_at timestamptz not null default now(),
  check (to_id <> author)
);
create index if not exists dms_to on public.dms (to_id, created_at desc);
create index if not exists dms_author on public.dms (author, created_at desc);
alter table public.dms enable row level security;

drop policy if exists "only the two people" on public.dms;
create policy "only the two people" on public.dms for select to authenticated using (author = auth.uid() or to_id = auth.uid());
drop policy if exists "send as yourself" on public.dms;
create policy "send as yourself" on public.dms for insert to authenticated with check (author = auth.uid() and not read);
drop policy if exists "mark read" on public.dms;
create policy "mark read" on public.dms for update to authenticated using (to_id = auth.uid()) with check (to_id = auth.uid());
revoke update on public.dms from anon, authenticated;
grant update (read) on public.dms to authenticated;   -- the receiver can only flip "read", nothing else

-- ---------- reports ----------
create table if not exists public.reports (
  post_id    uuid not null references public.posts on delete cascade,
  by_id      uuid not null default auth.uid() references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, by_id)
);
alter table public.reports enable row level security;
drop policy if exists "report as yourself" on public.reports;
create policy "report as yourself" on public.reports for insert to authenticated with check (by_id = auth.uid());

create or replace function public.hide_reported() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from reports where post_id = new.post_id) >= 3 then
    update posts set hidden = true where id = new.post_id;
  end if;
  return new;
end $$;
drop trigger if exists reports_hide on public.reports;
create trigger reports_hide after insert on public.reports for each row execute function public.hide_reported();

-- ---------- slow down: at most N posts / messages per person per minute ----------
create or replace function public.slow_down() returns trigger language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if (to_jsonb(new) ->> 'via') is not null then return new; end if; -- the Telegram bridge speaks for the whole group
  execute format('select count(*) from %I where author = $1 and created_at > now() - interval ''1 minute''', tg_table_name) into n using new.author;
  if n >= tg_argv[0]::int then raise exception 'slow down' using errcode = 'P0001'; end if;
  return new;
end $$;
drop trigger if exists posts_slow on public.posts;
create trigger posts_slow before insert on public.posts for each row execute function public.slow_down('6');
drop trigger if exists dms_slow on public.dms;
create trigger dms_slow before insert on public.dms for each row execute function public.slow_down('15');

-- ---------- live updates ----------
do $$ begin
  begin alter publication supabase_realtime add table public.posts; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.dms;   exception when duplicate_object then null; end;
end $$;

-- ---------- photos bucket: public to look at, you can only upload into your own folder ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 3145728, array['image/jpeg'])
on conflict (id) do update set public = true, file_size_limit = 3145728, allowed_mime_types = array['image/jpeg'];

drop policy if exists "upload into your own folder" on storage.objects;
create policy "upload into your own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "delete your own photos" on storage.objects;
create policy "delete your own photos" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and owner_id = auth.uid()::text);

-- =====================================================================================================
-- Community (community.js). Safe to run again on a project that already has the tables above.
-- =====================================================================================================

-- ---------- marks: small things people tick. One per person per (kind, ref); tap again = deleted ----------
--   going  ref = event id (data.js EVENTS), look = their cat, so the events page can draw it
--   vote   ref = VOTE.id (data.js), value = the option number
--   drank  ref = 'roaster|coffee|variety' ("I had this")
--   react  ref = '<post id>|<word>'
create table if not exists public.marks (
  id         uuid primary key default gen_random_uuid(),
  kind       text not null check (kind in ('going', 'vote', 'drank', 'react')),
  ref        text not null check (char_length(ref) between 1 and 80),
  value      text check (char_length(value) <= 40),
  author     uuid not null default auth.uid() references auth.users on delete cascade,
  name       text not null check (char_length(name) between 1 and 12),
  look       jsonb check (look is null or pg_column_size(look) <= 1000),
  created_at timestamptz not null default now(),
  unique (kind, ref, author)
);
alter table public.marks replica identity full; -- so a delete tells everyone which one went
alter table public.marks enable row level security;
drop policy if exists "read marks" on public.marks;
create policy "read marks" on public.marks for select using (true);
drop policy if exists "mark as yourself" on public.marks;
create policy "mark as yourself" on public.marks for insert to authenticated with check (author = auth.uid());
drop policy if exists "change your own mark" on public.marks;
create policy "change your own mark" on public.marks for update to authenticated using (author = auth.uid()) with check (author = auth.uid());
drop policy if exists "remove your own mark" on public.marks;
create policy "remove your own mark" on public.marks for delete to authenticated using (author = auth.uid());
drop trigger if exists marks_slow on public.marks;
create trigger marks_slow before insert on public.marks for each row execute function public.slow_down('30');

-- ---------- visits: check in at the counter (QR code -> ...?here=<code>). 5 = regular ----------
-- Hoa sets the code in Table Editor > counter (one row). Change it if it gets passed around: old QR codes stop working.
create table if not exists public.counter (code text not null);
alter table public.counter enable row level security; -- no policies: nobody can read the code from the page
insert into public.counter (code) select substr(md5(random()::text || clock_timestamp()::text), 1, 12) where not exists (select 1 from public.counter);

create table if not exists public.visits (
  author uuid not null default auth.uid() references auth.users on delete cascade,
  day    date not null default (now() at time zone 'Europe/Berlin')::date,
  primary key (author, day)
);
alter table public.visits enable row level security;
drop policy if exists "your own visits" on public.visits;
create policy "your own visits" on public.visits for select to authenticated using (author = auth.uid());

create or replace function public.check_in(code text) returns int language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not exists (select 1 from counter c where c.code = check_in.code) then
    raise exception 'bad code' using errcode = 'P0001';
  end if;
  insert into visits (author) values (auth.uid()) on conflict do nothing; -- once a day
  return (select count(*) from visits where author = auth.uid());
end $$;
revoke execute on function public.check_in(text) from public, anon;
grant execute on function public.check_in(text) to authenticated;

do $$ begin
  begin alter publication supabase_realtime add table public.marks; exception when duplicate_object then null; end;
end $$;

-- =====================================================================================================
-- Social (Dec 2026): replies, likes, profiles, telegram pings. Safe to run again.
-- Likes need nothing new: they are marks (kind 'react', ref '<post id>|like').
-- =====================================================================================================

-- ---------- replies (a post with a parent) + the poster's cat on every post (avatars, profiles) ----------
alter table public.posts add column if not exists parent uuid references public.posts on delete cascade;
alter table public.posts add column if not exists look jsonb check (look is null or pg_column_size(look) <= 1000);
alter table public.posts drop constraint if exists posts_kind_check;
alter table public.posts add constraint posts_kind_check check (kind in ('chat', 'review', 'photo', 'reply'));
alter table public.posts drop constraint if exists posts_reply_check;
alter table public.posts add constraint posts_reply_check
  check ((kind = 'reply') = (parent is not null) and (kind <> 'reply' or (body is not null and char_length(trim(body)) > 0)));
create index if not exists posts_parent on public.posts (parent);

-- ---------- telegram pings: a message in telegram when someone writes to you or replies to your post ----------
-- The site saves a one-time token here and opens t.me/<bot>?start=<token>; the bot (supabase/functions/telegram) finds the token
-- and keeps your telegram chat id. Nobody, you included, can read or set the chat id from the page: only the bot can.
create table if not exists public.pings (
  author     uuid primary key default auth.uid() references auth.users on delete cascade,
  token      text unique check (token ~ '^[0-9a-f]{32}$'),
  chat_id    bigint,
  last_ping  timestamptz,
  created_at timestamptz not null default now()
);
alter table public.pings enable row level security;
drop policy if exists "your own ping" on public.pings;
create policy "your own ping" on public.pings for all to authenticated using (author = auth.uid()) with check (author = auth.uid());
revoke insert, update on public.pings from anon, authenticated;
grant insert (token), update (token) on public.pings to authenticated;  -- the page can only set the token
grant select, delete on public.pings to authenticated;

-- =====================================================================================================
-- Profiles (Dec 2026): what people fill in about themselves + their cat, so a profile looks the same on any phone. Safe to run again.
-- "Keep your profile" needs no table: it adds an email to the visitor's anonymous account (Supabase Auth).
-- =====================================================================================================
create table if not exists public.profiles (
  author     uuid primary key default auth.uid() references auth.users on delete cascade,
  name       text check (char_length(name) between 1 and 12),
  bio        text check (char_length(bio) <= 80),
  fav        text check (char_length(fav) <= 80),          -- favourite coffee, 'roaster|coffee|variety'
  brew       text check (brew in ('v60', 'aeropress', 'espresso', 'french press', 'counter')),
  look       jsonb check (look is null or pg_column_size(look) <= 1000),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists "read profiles" on public.profiles;
create policy "read profiles" on public.profiles for select using (true);
drop policy if exists "your own profile" on public.profiles;
create policy "your own profile" on public.profiles for insert to authenticated with check (author = auth.uid());
drop policy if exists "change your own profile" on public.profiles;
create policy "change your own profile" on public.profiles for update to authenticated using (author = auth.uid()) with check (author = auth.uid());
drop policy if exists "remove your own profile" on public.profiles;
create policy "remove your own profile" on public.profiles for delete to authenticated using (author = auth.uid());
