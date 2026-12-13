begin;
create table public.reel_profiles(
 id uuid primary key default auth.uid() references auth.users on delete cascade,
 handle text unique not null check (handle ~ '^[a-z0-9_]{3,24}$')
);
create table public.reel_friends(
 id uuid primary key default gen_random_uuid(),
 sender uuid not null default auth.uid() references public.reel_profiles on delete cascade,
 recipient uuid not null references public.reel_profiles on delete cascade,
 accepted boolean not null default false,
 check(sender<>recipient)
);
create unique index reel_pair on public.reel_friends(least(sender,recipient),greatest(sender,recipient));
create index reel_sender on public.reel_friends(sender);
create index reel_recipient on public.reel_friends(recipient);
create table public.reel_posts(
 id uuid primary key default gen_random_uuid(),
 author uuid not null default auth.uid() references public.reel_profiles on delete cascade,
 created_at timestamptz not null default now(),
 title text not null check(length(title) between 1 and 300),
 poster text check(poster ~ '^/[a-zA-Z0-9]+[.](jpg|png|webp)$'),
 year text not null check(length(year)<=4),
 kind text not null check(kind in ('Movie','Series')),
 rating numeric(3,1) not null check(rating between 0 and 10),
 review text not null check(length(review)<=1500)
);
create index reel_recent on public.reel_posts(created_at desc);
alter table public.reel_profiles enable row level security;
alter table public.reel_friends enable row level security;
alter table public.reel_posts enable row level security;
revoke all on public.reel_profiles,public.reel_friends,public.reel_posts from public,anon,authenticated;
grant select on public.reel_profiles,public.reel_friends,public.reel_posts to authenticated;
grant insert(handle) on public.reel_profiles to authenticated;
grant insert(recipient),update(accepted) on public.reel_friends to authenticated;
grant insert(title,poster,year,kind,rating,review) on public.reel_posts to authenticated;
grant delete on public.reel_friends,public.reel_posts to authenticated;
create policy handles on public.reel_profiles for select to authenticated using(true);
create policy register on public.reel_profiles for insert to authenticated with check(id=auth.uid());
create policy participants on public.reel_friends for select to authenticated using(auth.uid() in(sender,recipient));
create policy request_friend on public.reel_friends for insert to authenticated with check(sender=auth.uid() and not accepted);
create policy accept_friend on public.reel_friends for update to authenticated using(recipient=auth.uid() and not accepted) with check(recipient=auth.uid() and accepted);
create policy disconnect on public.reel_friends for delete to authenticated using(auth.uid() in(sender,recipient));
create policy publish on public.reel_posts for insert to authenticated with check(author=auth.uid());
create policy retract on public.reel_posts for delete to authenticated using(author=auth.uid());
create policy feed on public.reel_posts for select to authenticated using(
 author=auth.uid() or exists(select 1 from public.reel_friends f where f.accepted and
 ((f.sender=auth.uid() and f.recipient=author) or (f.recipient=auth.uid() and f.sender=author)))
);
commit;
