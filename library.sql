-- Run once in Supabase SQL Editor
begin;
create table public.reel_libraries (
 owner uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 entries jsonb not null default '[]' check(jsonb_typeof(entries)='array'),
 revision uuid not null default gen_random_uuid()
);
alter table public.reel_libraries enable row level security;
revoke all on public.reel_libraries from anon, authenticated;
grant select,insert,update on public.reel_libraries to authenticated;
create policy own_library on public.reel_libraries for all to authenticated
using ((select auth.uid())=owner) with check ((select auth.uid())=owner);
commit;
