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
alter table public.posts enable row level security;

drop policy if exists "read visible posts" on public.posts;
create policy "read visible posts" on public.posts for select using (not hidden);
drop policy if exists "post as yourself" on public.posts;
create policy "post as yourself" on public.posts for insert to authenticated
  with check (author = auth.uid() and not hidden and (photo is null or photo like auth.uid()::text || '/%'));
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
